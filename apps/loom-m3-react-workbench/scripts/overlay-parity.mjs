import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium } from 'playwright'

const [vue, react, astro] = process.argv.slice(2)
assert.ok(vue && react && astro, 'Pass the Vue workbench URL, React workbench URL, and Astro fixture URL')

const viewport = { width: 1000, height: 1000 }
const modal = (trigger, name, path = '') => ({ trigger, name, path, role: 'dialog', kind: 'modal' })
const docked = (trigger, name, path = '') => ({ trigger, name, path, role: 'dialog', kind: 'menu' })
const menu = trigger => ({ trigger, path: '', role: 'menu', kind: 'menu' })
const workbench = [
  modal('Basic dialog', 'Review changes'),
  menu('Standard menu'),
  menu('Grouped menu'),
  menu('Vibrant menu'),
  docked('Project details', 'Project details'),
  docked('(?:Choose )?Docked date', 'Docked date'),
  docked('(?:Choose )?Docked date range', 'Docked date range'),
  modal('(?:Choose )?Modal date(?:,.*)?', 'Modal date'),
  modal('(?:Choose )?Modal date range(?:,.*)?', 'Modal date range'),
  modal('(?:Choose )?Modal range input(?:,.*)?', 'Modal range input'),
  modal('Choose time', 'Select time'),
]
const fixtures = [
  modal('Open details', 'Plan details'),
  menu('Actions'),
  docked('(?:Choose )?Appointment', 'Appointment', 'date-picker/'),
  docked('(?:Choose )?Docked date range', 'Docked date range', 'date-picker/'),
  modal('(?:Choose )?Meeting(?:,.*)?', 'Meeting', 'date-picker/'),
  modal('(?:Choose )?Visit(?:,.*)?', 'Visit', 'date-picker/'),
  modal('Change end time', 'Change end time', 'time-picker/'),
]

async function sampleMotion(page, kind, trigger, overlay, blockFocus) {
  const recording = await page.evaluateHandle(kind => {
    const tracks = { open: {}, close: {} }
    const items = { open: new Map(), close: new Map() }
    const exitOpacity = []
    let phase = 'open'
    let surface
    let frame
    const modalParts = {
      'dialog-content': 'surface',
      'dialog-body': 'body',
      'dialog-backdrop': 'scrim',
      'dialog-overlay': 'scrim',
    }

    const record = animation => {
      const effect = animation.effect
      if (!(effect instanceof KeyframeEffect)) return
      const target = effect.target
      if (kind === 'menu' && !(animation instanceof CSSTransition) && target.matches('[role^="menuitem"]')) {
        const owner = target.closest('[role="menu"]')
        if (!target.getClientRects().length || (surface ? owner !== surface : !owner?.hasAttribute('data-open'))) return
        const opacity = effect.getKeyframes().map(frame => Number(frame.opacity))
        if (opacity.every(Number.isFinite)) {
          const paintedOpacity = Number(getComputedStyle(target).opacity)
          const partial = paintedOpacity > 0 && paintedOpacity < Math.max(...opacity)
          items[phase].set(target, {
            opacity,
            delay: effect.getTiming().delay,
            top: target.getBoundingClientRect().top,
            partial: items[phase].get(target)?.partial || partial,
          })
        }
        return
      }
      if (!(animation instanceof CSSTransition)) return
      const slot = target.getAttribute('data-slot')
      let part = modalParts[slot]
      if (kind === 'menu') {
        if (['menu-content', 'popover-content', 'date-picker-surface'].includes(slot)) part = 'surface'
        else if (target.hasAttribute('data-menu-reveal')) part = 'reveal'
        else if (target.matches('[data-menu-surface] > *, [data-menu-surface] > ui-menu-sub > [role^="menuitem"]')) part = 'content'
        else return
      }
      if (!part || (surface && part !== 'scrim' && !surface.contains(target))) return
      const property = animation.transitionProperty
      const propertyName = property.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())
      const edges = ['top', 'right', 'bottom', 'left']
      if (kind === 'menu' && !['clip-path', 'opacity', 'translate', ...edges].includes(property)) return
      if (part === 'content' && property !== 'translate') return
      const shadowEdge = kind === 'menu' && edges.includes(property)
      const key = [part, effect.pseudoElement, shadowEdge ? 'shadow' : property].filter(Boolean).join(' ')
      if (tracks[phase][key]) return
      const { duration, easing, delay } = effect.getTiming()
      let values = effect.getKeyframes().map(value => value[propertyName])
      if (property === 'clip-path') {
        values = values.map(value => {
          const [insets] = value.slice(6).split(/ round|\)/, 1)
          const [top, right = top, bottom = top, left = right] = insets.split(/\s+/).map(parseFloat)
          return [top, right, bottom, left]
        })
      }
      tracks[phase][key] = { duration, easing, delay, values, edge: shadowEdge ? property : undefined }
    }

    const capture = () => {
      document.getAnimations().forEach(record)
    }
    const observeFrames = () => {
      capture()
      if (surface?.isConnected && surface.matches('[data-ending-style]') && getComputedStyle(surface).visibility === 'visible') {
        const pseudo = surface.querySelector(':scope > [data-slot="dialog-body"]') ? '::before' : null
        exitOpacity.push(Number(getComputedStyle(surface, pseudo).opacity))
      }
      frame = requestAnimationFrame(observeFrames)
    }
    const observer = new MutationObserver(capture)
    observer.observe(document.body, { attributes: true, subtree: true, attributeFilter: ['data-starting-style', 'data-ending-style'] })
    document.addEventListener('transitionrun', capture)
    observeFrames()
    return {
      close: element => { surface = element; phase = 'close' },
      stop: () => {
        observer.disconnect()
        document.removeEventListener('transitionrun', capture)
        cancelAnimationFrame(frame)
        return { tracks, exitOpacity, items: Object.fromEntries(Object.entries(items).map(([phase, rows]) => [
          phase, [...rows.values()].sort((a, b) => a.top - b.top),
        ])) }
      },
    }
  }, kind)
  let surface
  let blocked
  try {
    await trigger.press('Enter')
    surface = await overlay.elementHandle()
    await page.waitForFunction(({ element, kind }) => {
      const { opacity, visibility } = getComputedStyle(element)
      if (opacity !== '1' || visibility !== 'visible' || element.hasAttribute('data-starting-style')) return false
      const scrims = kind === 'modal'
        ? [...document.querySelectorAll('[data-slot="dialog-backdrop"], [data-slot="dialog-overlay"]')]
          .filter(scrim => scrim.getClientRects().length && getComputedStyle(scrim).visibility === 'visible')
        : []
      return [element, ...scrims].every(node => getComputedStyle(node).opacity === '1'
        && node.getAnimations({ subtree: true }).every(animation => !(animation instanceof CSSTransition)))
    }, { element: surface, kind })
    const placement = await surface.evaluate(element => {
      const { top, bottom, height } = element.getBoundingClientRect()
      return { side: element.dataset.side, top, bottom, height }
    })
    if (blockFocus) {
      blocked = await trigger.evaluateHandle(element => {
        let happened = false
        element.addEventListener('focus', () => {
          happened = true
          const end = performance.now() + 250
          while (performance.now() < end) {}
        }, { once: true })
        return () => happened
      })
    }
    await recording.evaluate((recording, surface) => recording.close(surface), surface)
    await page.keyboard.press('Escape')
    await page.waitForFunction(element => {
      const { display, visibility } = getComputedStyle(element)
      return !element.isConnected || display === 'none' || visibility === 'hidden'
    }, surface)
    if (blocked) assert.equal(await blocked.evaluate(happened => happened()), true, 'Focus must return to the trigger')
    return { placement, ...await recording.evaluate(recording => recording.stop()) }
  } finally {
    await blocked?.dispose()
    await surface?.dispose()
    await recording.evaluate(recording => recording.stop())
    await recording.dispose()
  }
}

async function trace(page, base, item) {
  const errors = []
  const onError = error => errors.push(error.message)
  const onResponse = response => {
    if (response.status() >= 400 && new URL(response.url()).origin === new URL(base).origin) {
      errors.push(`${response.status()} ${response.url()}`)
    }
  }
  page.on('pageerror', onError)
  page.on('response', onResponse)
  try {
    const url = new URL(item.path, base)
    if (page.url() !== url.href) assert.equal((await page.goto(url.href))?.status(), 200)
    const trigger = page.getByRole('button', { name: new RegExp(`^${item.trigger}$`, 'i') })
    await page.getByRole('main').waitFor()
    await page.waitForFunction(() => [...document.querySelectorAll('ui-dialog, ui-menu, ui-popover, loom-date-picker, loom-time-picker-dialog')]
      .every(element => customElements.get(element.localName)))
    await trigger.evaluate((element, top) => {
      element.scrollIntoView({ block: 'center', behavior: 'instant' })
      if (top !== undefined) scrollBy({ top: element.getBoundingClientRect().top - top, behavior: 'instant' })
    }, item.triggerTop)
    const overlay = page.getByRole(item.role, item.name ? { name: item.name, exact: true } : {})
    const result = await sampleMotion(page, item.kind, trigger, overlay, item.blockFocus)
    assert.deepEqual(errors, [])
    return result
  } finally {
    page.off('pageerror', onError)
    page.off('response', onResponse)
  }
}

const properties = {
  modal: {
    open: ['surface transform', 'surface ::before height', 'surface ::before opacity', 'body mask-size', 'body opacity', 'scrim opacity'],
    close: ['surface transform', 'surface ::before opacity', 'scrim opacity'],
  },
  menu: {
    open: ['surface opacity', 'surface ::before shadow', 'reveal clip-path', 'content translate'],
    close: ['surface opacity', 'surface ::before shadow', 'reveal clip-path', 'content translate'],
  },
}

function tracksFor(result, phase, name) {
  const track = result.tracks[phase][name]
  const side = result.placement.side
  if (track?.edge) {
    assert.equal(track.edge, side, `${phase} shadow follows the reveal`)
    return { ...track, edge: undefined }
  }
  if (name === 'content translate' && track) {
    const horizontal = side === 'left' || side === 'right'
    const direction = side === 'left' || side === 'top' ? -1 : 1
    const values = track.values.map(value => {
      const [x, y = 0] = value.split(/\s+/).map(parseFloat)
      assert.equal(horizontal ? y : x, 0, `${phase} contents stay on the reveal axis`)
      return (horizontal ? x : y) * direction + 0
    })
    assert.deepEqual(values, phase === 'open' ? [40, 0] : [0, 4], `${phase} contents move opposite the reveal`)
    return { ...track, values }
  }
  if (name !== 'reveal clip-path' || !track) return track
  const movingEdge = { bottom: 2, top: 0, left: 3, right: 1 }[side]
  assert.notEqual(movingEdge, undefined, 'The reveal must have a resolved placement')
  const values = track.values.map(vector => {
    assert.ok(vector.every((value, index) => index === movingEdge || value === 0),
      `${phase} reveal uses the ${side} edge: ${vector.join(', ')}`)
    return vector[movingEdge]
  })
  assert.deepEqual(values, phase === 'open' ? [100, 0] : [0, 100], `${phase} reveal covers the complete surface`)
  return { ...track, values }
}

function compare(actual, references, kind) {
  for (const [phase, expectedTracks] of Object.entries(properties[kind])) {
    const reference = references[kind]
    for (const name of expectedTracks) {
      const expected = tracksFor(reference, phase, name)
      const observed = tracksFor(actual, phase, name)
      assert.ok(expected, `Vue reference is missing ${phase} ${name}`)
      assert.ok(observed, `Missing ${phase} ${name}`)
      assert.deepEqual(observed, expected, `${phase} ${name}`)
    }
  }
}

function checkItemFades({ placement, items }) {
  for (const [phase, rows] of Object.entries(items)) {
    assert.ok(rows.length >= 2, `${phase} must fade individual menu rows`)
    assert.ok(rows.some(row => row.partial), `${phase} must paint an intermediate row opacity`)
    const ordered = (phase === 'open') !== (placement.side === 'top') ? rows : rows.toReversed()
    assert.ok(ordered.every(({ delay }, index) => index === 0 || delay > ordered[index - 1].delay),
      `${phase} must stagger rows from the correct edge`)
    for (const { opacity } of rows) {
      assert.equal(opacity[phase === 'open' ? 0 : 1], 0, `${phase} row must reach zero opacity`)
      assert.ok(opacity[phase === 'open' ? 1 : 0] > 0, `${phase} row must also be visible`)
    }
  }
}

async function interruptMenuOpening(page, url, name) {
  assert.equal((await page.goto(url))?.status(), 200)
  await page.waitForFunction(() => [...document.querySelectorAll('ui-menu')]
    .every(element => customElements.get(element.localName)))
  const trigger = page.getByRole('button', { name, exact: true })
  await trigger.evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }))
  const recording = await page.evaluateHandle(() => {
    let frame
    const result = new Promise(resolve => {
      let surface
      let interruption
      const painted = []
      const timeout = window.setTimeout(() => {
        cancelAnimationFrame(frame)
        resolve({ interruption, painted })
      }, 3000)

      function read() {
        surface ??= document.querySelector('[role="menu"][data-open]:popover-open')
        const row = surface?.querySelector('[role="menuitem"]')
        if (row) {
          const opacity = Number(getComputedStyle(row).opacity)
          const surfaceOpacity = Number(getComputedStyle(surface).opacity)
          if (interruption === undefined && opacity > 0.15 && opacity < 0.5 && surfaceOpacity > 0.42) {
            interruption = opacity
            row.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
          } else if (interruption !== undefined) {
            if (!surface.isConnected || surfaceOpacity === 0 || !surface.matches(':popover-open')) {
              clearTimeout(timeout)
              resolve({ interruption, painted })
              return
            }
            if (surface.matches('[data-closed], [data-ending-style]')) painted.push(opacity)
          }
        }
        frame = requestAnimationFrame(read)
      }
      frame = requestAnimationFrame(read)
    })
    return { result }
  })
  try {
    await trigger.press('Enter')
    const { interruption, painted } = await recording.evaluate(recording => recording.result)
    assert.ok(interruption, 'Interrupt an actual partially painted opening')
    assert.ok(painted.length, 'The interrupted menu must paint a closing frame')
    assert.ok(painted.every(opacity => opacity < 0.8), `Closing must continue without flashing a row: ${painted.join(', ')}`)
    await page.getByRole('menu').waitFor({ state: 'hidden' })
  } finally {
    await recording.dispose()
  }
}

test('picker surfaces use the Vue dialog and menu trajectories', async t => {
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport })
  page.setDefaultTimeout(8000)
  const [dialog, menu] = workbench
  const reference = {
    modal: await trace(page, vue, dialog),
    menu: await trace(page, vue, menu),
  }
  for (const [adapter, base, cases] of [
    ['Vue', vue, workbench.slice(2)],
    ['React', react, workbench],
    ['Astro', astro, fixtures],
  ]) {
    for (const item of cases) {
      await t.test(`${adapter} ${item.name ?? item.trigger}`, async () => {
        const result = await trace(page, base, item)
        compare(result, reference, item.kind)
        if (item.role === 'menu') checkItemFades(result)
      })
    }
  }
  await t.test('a docked date range reveals from the same edge with the same clearance', async () => {
    const range = docked('(?:Choose )?Docked date range', 'Docked date range')
    const triggerTop = 564
    const expected = await trace(page, vue, { ...range, triggerTop })
    const observed = await trace(page, react, { ...range, triggerTop })
    assert.equal(expected.placement.side, 'bottom')
    assert.deepEqual(observed.placement, expected.placement, 'Both ranges must open below the same trigger')
    compare(observed, reference, range.kind)
  })
  await t.test('a menu above the trigger reveals and retracts from its lower edge', async () => {
    for (const base of [vue, react]) {
      const result = await trace(page, base, { ...menu, triggerTop: 795 })
      assert.equal(result.placement.side, 'top')
      compare(result, reference, menu.kind)
      checkItemFades(result)
    }
  })
  for (const [adapter, base, name] of [
    ['Vue', vue, 'Standard menu'], ['React', react, 'Standard menu'], ['Astro', astro, 'Actions'],
  ]) {
    await t.test(`${adapter} menu can interrupt its opening without a row flashing`, async () => {
      await interruptMenuOpening(page, base, name)
    })
  }
  for (const [adapter, base, cases] of [
    ['Vue', vue, [dialog, menu, modal('Fullscreen dialog', 'Project settings')]],
    ['React', react, [dialog, menu, modal('Fullscreen dialog', 'Project settings')]],
    ['Astro', astro, fixtures.slice(0, 2)],
  ]) {
    for (const item of cases) {
      await t.test(`${adapter} ${item.trigger} paints its exit after focus returns`, async () => {
        const { exitOpacity } = await trace(page, base, { ...item, blockFocus: true })
        assert.ok(exitOpacity.some(value => value > 0 && value < 0.5),
          `Expected a visible closing frame below half opacity, received ${exitOpacity.join(', ')}`)
      })
    }
  }
})
