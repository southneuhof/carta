import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { preview } from 'astro'
import { chromium } from 'playwright'

const root = new URL('../', import.meta.url)

async function openPage(browser, origin, path, options) {
  const page = await browser.newPage(options)
  page.setDefaultTimeout(5000)
  const scripts = new Map()
  const errors = []
  page.on('pageerror', error => errors.push(error))
  page.on('response', response => {
    if (response.request().resourceType() === 'script' && !scripts.has(response.url())) {
      scripts.set(response.url(), response)
    }
  })
  assert.equal((await page.goto(new URL(path, origin).href)).status(), 200)
  return { page, scripts, errors }
}

async function scriptSizes(scripts) {
  let raw = 0
  let gzip = 0
  for (const [url, response] of scripts) {
    assert.ok(response.ok(), url)
    const path = new URL(url).pathname.slice(1)
    const body = await readFile(new URL(`dist/${path}`, root))
    raw += body.length
    gzip += gzipSync(body).length
    const map = JSON.parse(await readFile(new URL(`dist/${path}.map`, root), 'utf8'))
    assert.ok(map.sources.every(source => !/\/(?:vue|@vue|reka(?:-ui))\//.test(source)), path)
  }
  return { raw, gzip }
}

async function focusIs(locator) {
  await locator.and(locator.page().locator(':focus')).waitFor()
}

async function assertFloatingPaint(locator) {
  const paint = await locator.evaluate(el => {
    const css = getComputedStyle(el)
    return {
      topLayer: el.matches(':popover-open'),
      overflow: css.overflow,
      clip: css.clipPath,
      filter: css.filter,
      shadow: getComputedStyle(el, '::before').boxShadow,
      background: css.backgroundColor,
    }
  })
  assert.equal(paint.topLayer, true)
  assert.equal(paint.overflow, 'visible')
  assert.equal(paint.clip, 'none')
  assert.equal(paint.filter, 'none')
  assert.notEqual(paint.shadow, 'none')
  assert.equal(paint.background, 'rgba(0, 0, 0, 0)')
}

test('built Astro components work in Chromium', async t => {
  const server = await preview({ root: fileURLToPath(root), server: { host: '127.0.0.1', port: 0 } })
  t.after(() => server.stop())
  const address = server.server.address()
  const origin = `http://127.0.0.1:${address.port}`
  const browser = await chromium.launch()
  t.after(() => browser.close())

  await t.test('static Button uses M3 styles and links with JavaScript disabled', async () => {
    const { page, scripts } = await openPage(browser, origin, '/static/', { javaScriptEnabled: false })
    const link = page.getByRole('link', { name: 'Back to components' })
    const styles = await link.evaluate(el => {
      const css = getComputedStyle(el)
      return { height: el.getBoundingClientRect().height, color: css.backgroundColor }
    })
    assert.equal(styles.height, 40)
    assert.equal(styles.color, 'rgb(103, 80, 164)')
    assert.equal(scripts.size, 0)
    await link.click()
    assert.equal(new URL(page.url()).pathname, '/')
    await page.close()
  })

  await t.test('static Button delivers the ripple within its JavaScript budget', async () => {
    const { page, scripts, errors } = await openPage(browser, origin, '/static/')
    const link = page.getByRole('link', { name: 'Back to components' })
    await link.hover()
    await page.mouse.down()
    await link.locator('[data-slot="ripple"]').waitFor({ state: 'attached' })
    await page.mouse.move(600, 400)
    await page.mouse.up()

    const { raw, gzip } = await scriptSizes(scripts)
    t.diagnostic(`Static Button page: ${raw} B raw, ${gzip} B gzip`)
    assert.ok(gzip > 0 && gzip < 3000, `Static Button loaded ${gzip} B gzip`)
    assert.deepEqual(errors, [])
    await page.close()
  })

  await t.test('a switch page loads only its interactive entry', async () => {
    const { page, scripts, errors } = await openPage(browser, origin, '/switch/')
    const control = page.getByRole('switch', { name: 'Email updates' })
    await control.press('Space')
    assert.equal(await control.getAttribute('aria-checked'), 'true')
    assert.equal(await page.evaluate(() => Boolean(customElements.get('ui-menu'))), false)
    assert.deepEqual(errors, [])
    const { raw, gzip } = await scriptSizes(scripts)
    t.diagnostic(`Switch page, @ui-sdk/web/switch with dependencies: ${raw} B raw, ${gzip} B gzip`)
    await page.close()
  })

  await t.test('overlays animate, handle the keyboard and restore focus', async () => {
    const { page, scripts, errors } = await openPage(browser, origin, '/')
    await page.waitForFunction(() => ['ui-menu', 'ui-select', 'ui-dialog'].every(tag => customElements.get(tag)))
    await page.evaluate(() => {
      document.addEventListener('transitionrun', event => {
        if (!event.pseudoElement && event.target.matches('ui-dialog-content, ui-dialog-backdrop, [data-menu-shadow], [data-menu-reveal]')) {
          const owner = event.target.closest('[data-menu-shadow]') ?? event.target
          const state = owner.hasAttribute('data-open') ? 'open' : 'closed'
          const { dataset } = event.target
          dataset.transitions = [dataset.transitions, `${state}:${event.propertyName}`].filter(Boolean).join(' ')
        }
      })
    })

    const menuTrigger = page.getByRole('button', { name: 'Actions' })
    const menu = page.locator('ui-menu-content')
    await menuTrigger.press('ArrowDown')
    await menu.waitFor()
    await assertFloatingPaint(menu)
    await focusIs(page.getByRole('menuitem', { name: 'Rename' }))
    await page.keyboard.press('ArrowDown')
    const disabledItem = page.getByRole('menuitem', { name: 'Delete' })
    await focusIs(disabledItem)
    await page.keyboard.press('Enter')
    assert.ok(await menu.isVisible())
    await page.keyboard.press('ArrowDown')
    const archive = page.getByRole('menuitem', { name: 'Archive' })
    await focusIs(archive)
    await page.waitForFunction(() => document.querySelector('ui-menu-content > [data-menu-reveal]')?.dataset.transitions?.split(' ').includes('open:clip-path'))
    await page.keyboard.press('Escape')
    await menu.waitFor({ state: 'hidden' })
    await focusIs(menuTrigger)

    await menuTrigger.press('ArrowDown')
    const showPreview = menu.getByRole('menuitemcheckbox', { name: 'Show preview' })
    assert.equal(await showPreview.getAttribute('aria-checked'), 'false')
    await showPreview.press('Space')
    assert.equal(await showPreview.getAttribute('aria-checked'), 'true')
    const previewIndicator = showPreview.locator('[data-slot="menu-checkbox-item-indicator"]')
    await previewIndicator.waitFor()
    assert.equal(await menu.getByRole('menuitemcheckbox', { name: 'Show comments' }).getAttribute('aria-checked'), 'false')
    await showPreview.press('Space')
    assert.equal(await showPreview.getAttribute('aria-checked'), 'false')
    await previewIndicator.waitFor({ state: 'hidden' })
    const listView = menu.getByRole('menuitemradio', { name: 'List view' })
    const gridView = menu.getByRole('menuitemradio', { name: 'Grid view' })
    assert.equal(await listView.getAttribute('aria-checked'), 'true')
    assert.equal(await gridView.getAttribute('aria-checked'), 'false')
    await gridView.press('Enter')
    assert.equal(await gridView.getAttribute('aria-checked'), 'true')
    assert.equal(await listView.getAttribute('aria-checked'), 'false')
    await page.keyboard.press('Escape')
    await menu.waitFor({ state: 'hidden' })

    const selectTrigger = page.getByRole('combobox', { name: 'Plan' })
    const value = selectTrigger.locator('[data-slot="select-value"]')
    assert.equal(await value.innerText(), 'Choose a plan')
    const list = page.locator('ui-select-content')
    await selectTrigger.press('ArrowDown')
    await list.waitFor()
    await page.waitForFunction(() => document.querySelector('ui-select-content')?.dataset.transitions?.split(' ').includes('open:opacity'))
    await assertFloatingPaint(list)
    assert.equal(await list.evaluate(el => el.offsetWidth), 224)
    const plans = list.getByRole('group', { name: 'Individual plans' })
    await plans.getByText('Individual plans').and(plans.locator('[data-slot="select-label"]')).waitFor()
    const separator = plans.locator('[data-slot="select-separator"]')
    await separator.waitFor()
    assert.equal(await separator.getAttribute('aria-hidden'), 'true')
    await page.keyboard.press('ArrowDown')
    await focusIs(page.getByRole('option', { name: 'Plus' }))
    await page.keyboard.press('Enter')
    await list.waitFor({ state: 'hidden' })
    assert.equal(await value.innerText(), 'Plus')
    await selectTrigger.press('ArrowDown')
    await list.waitFor()
    await page.keyboard.press('Escape')
    await list.waitFor({ state: 'hidden' })
    await focusIs(selectTrigger)

    const dialogTrigger = page.getByRole('button', { name: 'Open details' })
    const dialog = page.getByRole('dialog', { name: 'Plan details' })
    const scrim = page.locator('ui-dialog-backdrop')
    await page.evaluate(() => {
      const observer = new MutationObserver(records => {
        for (const { target } of records) {
          if (target.hasAttribute('data-starting-style')) {
            const part = target.matches('ui-dialog-content') ? '::before' : null
            target.dataset.firstOpacity = getComputedStyle(target, part).opacity
          }
        }
      })
      for (const element of document.querySelectorAll('ui-dialog-content, ui-dialog-backdrop')) {
        observer.observe(element, { attributes: true, attributeFilter: ['data-starting-style'] })
      }
    })
    await dialogTrigger.press('Enter')
    await dialog.waitFor()
    for (const layer of [dialog, scrim]) {
      assert.equal(await layer.getAttribute('data-first-opacity'), '0')
    }
    const done = dialog.getByRole('button', { name: 'Done' })
    const close = dialog.getByRole('button', { name: 'Close', exact: true })
    const heading = await dialog.getByRole('heading', { name: 'Plan details' }).boundingBox()
    const closeBox = await close.boundingBox()
    assert.ok(closeBox.x >= heading.x + heading.width && closeBox.y < heading.y + heading.height
      && closeBox.y + closeBox.height > heading.y, 'The close button must sit beside the title')
    await focusIs(done)
    await page.keyboard.press('Tab')
    await focusIs(close)
    await page.keyboard.press('Tab')
    await focusIs(done)
    await page.waitForFunction(() => Number(getComputedStyle(document.querySelector('ui-dialog-backdrop')).opacity) === 1)
    const panelStyle = await dialog.evaluate(el => {
      const style = getComputedStyle(el)
      return { shadow: getComputedStyle(el, '::before').boxShadow, padding: style.padding, width: el.getBoundingClientRect().width }
    })
    assert.notEqual(panelStyle.shadow, 'none')
    assert.equal(panelStyle.padding, '24px')
    assert.equal(panelStyle.width, 560)
    const scrimStyle = await scrim.evaluate(el => {
      const style = getComputedStyle(el)
      const rect = el.getBoundingClientRect()
      return { color: style.backgroundColor, fillsViewport: rect.width === innerWidth && rect.height === innerHeight }
    })
    assert.equal(scrimStyle.fillsViewport, true)
    assert.match(scrimStyle.color, /0\.32/)
    await page.keyboard.press('Escape')
    await page.locator('ui-dialog-content').waitFor({ state: 'hidden' })
    await focusIs(dialogTrigger)

    for (const [tag, enter, exit] of [
      ['ui-menu-content', 'opacity', 'visibility'],
      ['ui-select-content', 'opacity', 'visibility'],
      ['ui-dialog-content', 'transform', 'transform'],
      ['ui-dialog-backdrop', 'opacity', 'opacity'],
    ]) {
      const layer = page.locator(tag)
      const transitions = await layer.getAttribute('data-transitions')
      assert.ok(transitions?.split(' ').includes(`open:${enter}`), `${tag} enter: ${transitions}`)
      assert.ok(transitions?.split(' ').includes(`closed:${exit}`), `${tag} exit: ${transitions}`)
    }
    assert.deepEqual(errors, [])
    assert.equal(await page.locator('astro-island').count(), 0)
    const { raw, gzip } = await scriptSizes(scripts)
    t.diagnostic(`Interactive fixture, all UI SDK entries with dependencies: ${raw} B raw, ${gzip} B gzip`)
    await page.close()
  })

  await t.test('tabs, accordion and form controls expose their keyboard state', async () => {
    const { page, errors } = await openPage(browser, origin, '/')
    const tab = page.getByRole('tab', { name: 'Overview' })
    await tab.press('ArrowRight')
    const billing = page.getByRole('tab', { name: 'Billing' })
    await focusIs(billing)
    assert.equal(await billing.getAttribute('aria-selected'), 'true')
    await page.getByRole('tabpanel', { name: 'Billing' }).waitFor()
    assert.equal(await billing.evaluate(el => el.offsetHeight), 48)
    assert.ok(await page.locator('ui-tabs-indicator').evaluate(el => el.offsetWidth > 0))

    const shipping = page.getByRole('button', { name: 'Shipping' })
    const returns = page.getByRole('button', { name: 'Returns' })
    await shipping.press('Tab')
    await focusIs(returns)
    const region = page.locator('ui-accordion-panel').filter({ hasText: 'Returns close after 30 days.' })
    await region.evaluate(el => {
      el.addEventListener('transitionend', event => {
        if (event.target === el && event.propertyName === 'height') el.dataset.heightTransition = 'done'
      })
    })
    await returns.press('Enter')
    const panel = page.getByRole('region', { name: 'Returns' })
    await panel.and(page.locator('[data-height-transition="done"]')).waitFor()
    assert.equal(await returns.getAttribute('aria-expanded'), 'true')
    assert.ok(await panel.evaluate(el => el.offsetHeight > 0))
    await returns.press('Space')
    await panel.waitFor({ state: 'hidden' })
    await focusIs(returns)

    const checkbox = page.getByRole('checkbox', { name: 'Accept terms' })
    await checkbox.press('Space')
    assert.equal(await checkbox.getAttribute('aria-checked'), 'true')
    const standard = page.getByRole('radio', { name: 'Standard' })
    await standard.press('ArrowDown')
    const express = page.getByRole('radio', { name: 'Express' })
    await focusIs(express)
    assert.equal(await express.getAttribute('aria-checked'), 'true')
    assert.ok(await express.evaluate(el => getComputedStyle(el).display === 'grid'))

    const popover = page.getByRole('button', { name: 'More information' })
    await popover.press('Enter')
    const info = page.getByRole('dialog', { name: 'More information' })
    await info.waitFor()
    await assertFloatingPaint(info)
    await page.waitForFunction(popup => {
      const anchor = document.getElementById('shipping-anchor').getBoundingClientRect()
      const bounds = popup.getBoundingClientRect()
      return Math.abs(bounds.left - anchor.left) < 1 && Math.abs(bounds.top - anchor.bottom - 4) < 1
    }, await info.elementHandle())
    await page.keyboard.press('Escape')
    await info.waitFor({ state: 'hidden' })
    await focusIs(popover)
    await popover.press('Enter')
    await info.getByRole('button', { name: 'Close information' }).press('Space')
    await info.waitFor({ state: 'hidden' })
    await focusIs(popover)

    assert.deepEqual(errors, [])
    await page.close()
  })

  await t.test('tooltip scales and fades on hover and dismissal', async () => {
    const { page, errors } = await openPage(browser, origin, '/')
    await page.waitForFunction(() => customElements.get('ui-tooltip'))
    const tooltip = page.locator('[data-slot="tooltip-content"]')
    await tooltip.evaluate(el => {
      el.addEventListener('transitionrun', event => {
        const state = el.hasAttribute('data-open') ? 'open' : 'closed'
        const transitions = el.getAttribute('data-transitions') ?? ''
        el.setAttribute('data-transitions', `${transitions} ${state}:${event.propertyName}`)
      })
    })
    const help = page.getByRole('button', { name: 'Help' })
    await help.hover()
    await tooltip.waitFor()
    const tip = await tooltip.elementHandle()
    await page.waitForFunction(el => el.dataset.transitions?.includes('open:scale'), tip)
    assert.deepEqual(await tooltip.evaluate(el => {
      const css = getComputedStyle(el)
      return [el.matches(':popover-open'), css.backgroundColor, css.clipPath]
    }), [true, 'rgb(50, 47, 53)', 'none'])
    await page.waitForFunction(el => getComputedStyle(el).scale === '1', tip)
    await page.mouse.move(1, 1)
    await tooltip.waitFor({ state: 'hidden' })
    const transitions = await tooltip.getAttribute('data-transitions')
    for (const expected of ['open:opacity', 'closed:opacity', 'closed:scale']) {
      assert.ok(transitions?.includes(expected), transitions)
    }
    assert.deepEqual(await help.evaluate(el => [
      el.offsetWidth, el.offsetHeight, getComputedStyle(el).borderInlineStartWidth,
    ]), [40, 40, '1px'])
    assert.deepEqual(errors, [])
    await page.close()
  })
})

const families = {
  'split-button': async page => {
    const primary = page.getByRole('button', { name: 'Print', exact: true })
    const trigger = page.getByRole('button', { name: 'Print options' })
    assert.equal(await primary.evaluate(el => el.offsetHeight), 96)
    await primary.hover()
    await page.mouse.down()
    await primary.locator('[data-slot="ripple"]').waitFor({ state: 'attached' })
    await page.mouse.up()
    assert.equal(await page.getByRole('button', { name: 'Disabled options' }).isDisabled(), true)
    await trigger.press('ArrowDown')
    const disabled = page.getByRole('menuitem', { name: 'Unavailable' })
    await focusIs(disabled)
    await page.keyboard.press('Enter')
    assert.equal(await trigger.getAttribute('aria-expanded'), 'true')
    const item = page.getByRole('menuitem', { name: 'Save PDF' })
    await item.evaluate(el => el.addEventListener('select', () => { el.dataset.chosen = 'true' }))
    await page.keyboard.press('ArrowDown')
    await focusIs(item)
    await page.keyboard.press('Enter')
    await item.waitFor({ state: 'hidden' })
    assert.equal(await page.locator('ui-menu-item[value="pdf"]').getAttribute('data-chosen'), 'true')
    await focusIs(trigger)
  },
  'fab-menu': async page => {
    const trigger = page.getByRole('button', { name: 'Create' })
    await trigger.press('Space')
    const close = page.getByRole('button', { name: 'Close create' })
    await focusIs(close)
    assert.equal(await close.getAttribute('aria-expanded'), 'true')
    assert.equal(await close.evaluate(el => el.offsetHeight), 56)
    assert.equal(await page.getByRole('button', { name: 'New folder' }).isDisabled(), true)
    await page.keyboard.press('Tab')
    const item = page.getByRole('button', { name: 'New file' })
    await focusIs(item)
    await page.keyboard.press('Enter')
    await item.waitFor({ state: 'hidden' })
    await focusIs(trigger)
    await trigger.click()
    await page.getByRole('button', { name: 'Share' }).click()
    await item.waitFor({ state: 'hidden' })
    await page.getByRole('button', { name: 'Send link' }).waitFor()
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Send link' }).waitFor({ state: 'hidden' })
    await focusIs(page.getByRole('button', { name: 'Share' }))
  },
  sheet: async page => {
    const trigger = page.getByRole('button', { name: 'Show details' })
    assert.equal(await page.getByRole('button', { name: 'Disabled details' }).isDisabled(), true)
    await trigger.press('Enter')
    const dialog = page.getByRole('dialog', { name: 'Order details' })
    const surface = await dialog.elementHandle()
    await page.waitForFunction(el => Math.round(el.getBoundingClientRect().bottom) === innerHeight, surface)
    await surface.dispose()
    assert.equal(await dialog.evaluate(el => getComputedStyle(el).borderTopLeftRadius), '28px')
    const done = dialog.getByRole('button', { name: 'Done' })
    await focusIs(done)
    await page.mouse.click(10, 10)
    await dialog.waitFor()
    await done.press('Space')
    await dialog.waitFor({ state: 'hidden' })
    await focusIs(trigger)
  },
  'context-menu': async page => {
    const target = page.getByText('Right click on the file')
    await target.click({ button: 'right', position: { x: 12, y: 12 } })
    const menu = page.getByRole('menu')
    await menu.waitFor()
    await assertFloatingPaint(page.locator('[data-slot="context-menu-content"]'))
    const deleted = menu.getByRole('menuitem', { name: 'Delete' })
    assert.equal(await deleted.getAttribute('aria-disabled'), 'true')
    const checkbox = menu.getByRole('menuitemcheckbox', { name: 'Show preview' })
    await checkbox.click()
    assert.equal(await checkbox.getAttribute('aria-checked'), 'true')
    await page.keyboard.press('Escape')
    await menu.waitFor({ state: 'hidden' })
    await focusIs(target)
    await target.press('Shift+F10')
    const compact = page.getByRole('menuitemradio', { name: 'Compact' })
    await compact.click()
    await menu.waitFor({ state: 'hidden' })
    await target.press('Shift+F10')
    assert.equal(await compact.getAttribute('aria-checked'), 'true')
    const share = page.getByRole('menuitem', { name: 'Share' })
    await share.press('ArrowRight')
    const copy = page.getByRole('menuitem', { name: 'Copy link' })
    await focusIs(copy)
    await copy.press('Enter')
    await menu.waitFor({ state: 'hidden' })
    await focusIs(target)
  },
  combobox: async page => {
    const input = page.getByRole('combobox', { name: 'Fruit', exact: true })
    const disabled = page.getByRole('combobox', { name: 'Disabled fruit' })
    assert.equal(await disabled.isDisabled(), true)
    await input.pressSequentially('ban')
    const option = page.getByRole('option', { name: 'Banana' })
    await option.waitFor()
    assert.equal(await page.getByRole('option', { name: 'Apple' }).count(), 0)
    await input.press('ArrowDown')
    await input.press('Enter')
    assert.equal(await input.inputValue(), 'Banana')
    const selectedFruit = () => page.locator('#fruit').evaluate(form => new FormData(form).get('fruit'))
    assert.equal(await selectedFruit(), 'banana')
    assert.equal(await input.getAttribute('aria-expanded'), 'false')
    await focusIs(input)
    await page.getByRole('button', { name: 'Clear selection' }).click()
    assert.equal(await input.inputValue(), '')
    assert.equal(await selectedFruit(), null)
    await focusIs(input)

    const favorite = page.getByRole('combobox', { name: 'Favorite fruit' })
    const favoriteForm = page.locator('#fruit-default')
    const favoriteListbox = favoriteForm.getByRole('listbox')
    await favorite.pressSequentially('app')
    await favoriteListbox.getByRole('option', { name: 'Apple' }).click()
    await favorite.fill('ban')
    await favoriteListbox.getByRole('option', { name: 'Banana' }).waitFor()
    assert.equal(await favorite.inputValue(), 'ban')
    await page.getByRole('button', { name: 'Clear search' }).click()
    assert.equal(await favorite.inputValue(), '')
    assert.equal(await favoriteForm.evaluate(form => new FormData(form).get('fruit')), 'apple')

    const search = page.getByRole('combobox', { name: 'Find fruit' })
    const searchListbox = page.locator('#fruit-search').getByRole('listbox')
    await search.pressSequentially('ban')
    await searchListbox.getByRole('option', { name: 'Banana' }).waitFor()
    await input.click()
    await focusIs(input)
    await searchListbox.waitFor({ state: 'hidden' })
    assert.equal(await search.inputValue(), 'ban')
  },
  slider: async page => {
    const volume = page.getByRole('slider', { name: 'Volume', exact: true })
    await volume.press('ArrowRight')
    assert.equal(await volume.inputValue(), '30')
    await focusIs(volume)
    const track = page.locator('[data-slot="slider-track"]').first()
    assert.equal(await track.evaluate(el => el.offsetHeight), 16)
    await page.getByText('30', { exact: true }).filter({ visible: true }).first().waitFor()
    await track.click({ position: { x: 150, y: 8 } })
    assert.equal(await volume.inputValue(), '50')
    await focusIs(volume)
    assert.equal(await track.locator('[data-slot="slider-range"]').evaluate(el => el.offsetWidth), 150)
    const high = page.getByRole('slider', { name: 'Price 2' })
    await high.press('ArrowLeft')
    assert.equal(await high.inputValue(), '60')
    assert.equal(await page.getByRole('slider', { name: 'Price 1' }).inputValue(), '20')
    const disabled = page.getByRole('slider', { name: 'Disabled volume' })
    assert.equal(await disabled.isDisabled(), true)
    assert.equal(await disabled.inputValue(), '30')

    const geometry = id => page.locator(`#${id} [data-slot="slider-track"]`).evaluate(el => {
      const track = el.getBoundingClientRect()
      const fill = el.querySelector('[data-slot="slider-range"]').getBoundingClientRect()
      return [fill.left - track.left, fill.width, track.bottom - fill.bottom, fill.height]
    })
    const balance = page.getByRole('slider', { name: 'Balance', exact: true })
    assert.deepEqual((await geometry('balance')).slice(0, 2), [75, 75])
    await balance.press('Home')
    assert.deepEqual((await geometry('balance')).slice(0, 2), [0, 150])
    await balance.press('End')
    assert.deepEqual((await geometry('balance')).slice(0, 2), [150, 150])
    const stopColors = await page.locator('#balance [data-slot="slider-stop"]').evaluateAll(stops =>
      stops.map(stop => getComputedStyle(stop).backgroundColor))
    assert.equal(new Set(stopColors.slice(0, 4)).size, 1)
    assert.equal(new Set(stopColors.slice(4)).size, 1)
    assert.notEqual(stopColors[0], stopColors[4])
    const vertical = page.getByRole('slider', { name: 'Vertical balance' })
    assert.deepEqual((await geometry('vertical-balance')).slice(2), [72, 36])
    await vertical.press('Home')
    assert.deepEqual((await geometry('vertical-balance')).slice(2), [0, 72])
    assert.deepEqual((await geometry('centered-range')).slice(0, 2), [60, 150])

    for (const [size, height] of [['xs', 16], ['sm', 24], ['md', 40], ['lg', 56], ['xl', 96]]) {
      const track = page.locator(`#size-${size} [data-slot="slider-track"]`)
      assert.equal(await track.evaluate(el => el.offsetHeight), height)
      assert.equal(await track.locator('[data-slot="slider-inset-icon"]').isVisible(), height >= 40)
    }
    await page.getByRole('slider', { name: 'md' }).press('Home')
    assert.equal(await page.locator('#size-md [data-slot="slider-inset-icon"]').isVisible(), false)
  },
  snackbar: async page => {
    const notice = page.locator('#archive-notice')
    const timed = page.locator('#saved-notice')
    await timed.waitFor()
    assert.equal(await notice.evaluate(el => getComputedStyle(el).display), 'flex')
    assert.equal(await notice.evaluate(el => el.offsetHeight >= 48), true)
    await notice.evaluate(el => el.addEventListener('action', () => { el.dataset.undone = 'true' }))
    await notice.getByRole('button', { name: 'Undo' }).press('Enter')
    await notice.waitFor({ state: 'hidden' })
    assert.equal(await notice.getAttribute('data-undone'), 'true')
    await timed.waitFor({ state: 'hidden' })
    await notice.evaluate(el => { el.hidden = false })
    await notice.getByRole('button', { name: 'Dismiss notification' }).click()
    await notice.waitFor({ state: 'hidden' })
  },
  'date-picker': async page => {
    const form = page.locator('#dates')
    const field = page.getByRole('textbox', { name: 'Appointment', exact: true })
    const trigger = page.getByRole('button', { name: 'Choose appointment' })
    const dialog = page.getByRole('dialog', { name: 'Appointment' })
    await trigger.press('Enter')
    await dialog.waitFor()
    for (const direction of ['previous', 'next']) {
      const chevron = dialog.locator(`[data-date-chevron="${direction}"]`)
      assert.match(await chevron.evaluate(el => getComputedStyle(el).maskImage), /^url\(/)
    }
    const seventeenth = dialog.getByRole('gridcell', { name: /October 17, 2026/ })
    await seventeenth.click()
    assert.equal(await field.inputValue(), '2026-10-16')
    await dialog.getByRole('button', { name: 'Cancel' }).click()
    await dialog.waitFor({ state: 'hidden' })
    await focusIs(trigger)
    await trigger.press('Enter')
    await seventeenth.press('Space')
    await dialog.getByRole('button', { name: 'OK' }).click()
    assert.equal(await field.inputValue(), '2026-10-17')
    const values = await form.evaluate(el => {
      const data = new FormData(el)
      return [data.get('date'), ...data.getAll('travel')]
    })
    assert.deepEqual(values, ['2026-10-17', '2026-10-12', '2026-10-16'])
    assert.equal(await page.getByLabel('Select date', { exact: true }).isDisabled(), true)
    assert.equal(await page.getByRole('textbox', { name: 'Select date range', exact: true }).inputValue(), '2026-11-12 – 2026-11-18')
    await field.fill('2026-10-04')
    assert.equal(await field.getAttribute('aria-invalid'), 'true')
    assert.equal(await form.evaluate(el => new FormData(el).get('date')), '2026-10-17')
    await field.fill('2026-10-19')
    assert.equal(await field.getAttribute('aria-invalid'), 'false')
    assert.equal(await form.evaluate(el => new FormData(el).get('date')), '2026-10-19')

    const week = page.locator('[data-selection="week"]')
    await week.getByRole('gridcell', { name: /22 October 2026/ }).click()
    assert.deepEqual(await form.evaluate(el => new FormData(el).getAll('week')), ['2026-10-19', '2026-10-25'])

    await page.getByRole('button', { name: 'Choose meeting' }).press('Enter')
    const calendar = page.getByRole('dialog', { name: 'Meeting' })
    await calendar.getByRole('gridcell', { name: /October 18, 2026/ }).click()
    await calendar.getByRole('button', { name: 'OK' }).click()
    assert.equal(await form.evaluate(el => new FormData(el).get('meeting')), '2026-10-18')

    const deadline = page.getByRole('button', { name: 'Choose deadline' })
    await deadline.press('Enter')
    const modal = page.getByRole('dialog', { name: 'Deadline' })
    const draft = modal.getByLabel('Deadline')
    const confirm = modal.getByRole('button', { name: 'OK' })
    const deadlineValue = () => form.evaluate(el => new FormData(el).get('deadline'))
    await draft.fill('2026-10-25')
    assert.equal(await confirm.isDisabled(), true)
    assert.equal(await form.evaluate(el => el.checkValidity()), true)
    await draft.fill('2026-10-23')
    assert.equal(await deadlineValue(), '2026-10-16')
    await modal.getByRole('button', { name: 'Cancel' }).click()
    await modal.waitFor({ state: 'hidden' })
    await focusIs(deadline)
    await deadline.press('Enter')
    assert.equal(await draft.inputValue(), '2026-10-16')
    await draft.fill('2026-10-23')
    await confirm.press('Enter')
    await modal.waitFor({ state: 'hidden' })
    assert.equal(await deadlineValue(), '2026-10-23')
    await focusIs(deadline)

    await page.getByRole('button', { name: 'Choose visit' }).press('Enter')
    const visit = page.getByRole('dialog', { name: 'Visit' })
    await visit.getByLabel('Visit start').fill('2026-10-20')
    assert.equal(await visit.getByRole('button', { name: 'OK' }).isDisabled(), true)
    await visit.getByLabel('Visit end').fill('2026-10-21')
    await visit.getByRole('button', { name: 'Switch to calendar' }).click()
    assert.equal(await visit.getByRole('grid').count(), 3)
    await visit.getByRole('gridcell', { name: /October 30, 2026/ }).click()
    await visit.getByRole('gridcell', { name: /November 2, 2026/ }).click()
    await visit.getByRole('button', { name: 'Switch to text input' }).click()
    assert.equal(await visit.getByLabel('Visit start').inputValue(), '2026-10-30')
    assert.equal(await visit.getByLabel('Visit end').inputValue(), '2026-11-02')
    assert.deepEqual(await form.evaluate(el => new FormData(el).getAll('visit')), ['2026-10-12', '2026-10-16'])
    await visit.getByRole('button', { name: 'OK' }).click()
    assert.deepEqual(await form.evaluate(el => new FormData(el).getAll('visit')), ['2026-10-30', '2026-11-02'])
  },
  'time-picker': async page => {
    const form = page.locator('#times')
    const readTime = name => form.evaluate((el, name) => new FormData(el).get(name), name)
    const input = page.getByRole('group', { name: 'Start time' })
    const hour = input.getByRole('textbox', { name: 'Hour' })
    const minute = input.getByRole('textbox', { name: 'Minute' })
    await hour.fill('24')
    assert.equal(await form.evaluate(el => el.checkValidity()), false)
    await hour.selectText()
    await hour.pressSequentially('14')
    await minute.selectText()
    await minute.pressSequentially('25')
    assert.equal(await form.evaluate(el => el.checkValidity()), true)
    assert.deepEqual(await form.evaluate(el => new FormData(el).getAll('start')), ['14:25'])

    const dialPicker = page.getByRole('group', { name: 'Dial time' })
    const clock = dialPicker.getByRole('slider', { name: 'Clock hours' })
    const face = await clock.boundingBox()
    await clock.click({ position: { x: face.width * 0.9, y: face.height * 0.5 } })
    const clockMinutes = dialPicker.getByRole('slider', { name: 'Clock minutes' })
    await clockMinutes.press('ArrowUp')
    await dialPicker.getByRole('button', { name: 'PM', exact: true }).click()
    assert.equal(await readTime('dial'), '15:31:15')
    await dialPicker.getByRole('button', { name: 'Switch to keyboard input' }).press('Space')
    const dialHour = dialPicker.getByRole('textbox', { name: 'Hour' })
    await focusIs(dialHour)
    await dialHour.fill('12')
    await dialPicker.getByRole('button', { name: 'Switch to clock dial' }).click()
    assert.equal(await clock.getAttribute('aria-valuenow'), '12')
    assert.equal(await readTime('dial'), '12:31:15')

    const scroll = page.getByRole('group', { name: 'Scroll time' })
    await scroll.getByRole('spinbutton', { name: 'Hour' }).press('End')
    const wheel = scroll.getByRole('spinbutton', { name: 'Minute' })
    await wheel.hover()
    await page.mouse.wheel(0, 56)
    await page.waitForFunction(() => new FormData(document.querySelector('#times')).get('scroll') === '23:21')
    const disabled = page.getByRole('group', { name: 'Disabled time' })
    assert.equal(await disabled.getByRole('spinbutton', { name: 'Minute' }).isDisabled(), true)
    assert.equal(await readTime('disabled'), null)

    const trigger = page.getByRole('button', { name: 'Change end time' })
    await trigger.press('Enter')
    const dialog = page.getByRole('dialog', { name: 'Change end time' })
    const draftHour = dialog.getByRole('spinbutton', { name: 'Hour' })
    await draftHour.press('Home')
    await dialog.getByRole('button', { name: 'OK' }).click()
    await dialog.waitFor()
    assert.equal(await form.evaluate(el => el.checkValidity()), true)
    await draftHour.press('End')
    assert.equal(await readTime('end'), '12:00')
    await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
    await focusIs(trigger)
    await trigger.press('Enter')
    assert.equal(await draftHour.getAttribute('aria-valuenow'), '12')
    await draftHour.press('ArrowUp')
    await dialog.getByRole('button', { name: 'OK' }).press('Enter')
    await dialog.waitFor({ state: 'hidden' })
    assert.deepEqual(await form.evaluate(el => new FormData(el).getAll('end')), ['13:00'])
    await focusIs(trigger)
    await page.locator('ui-dialog-backdrop:popover-open').waitFor({ state: 'detached' })
    await page.getByRole('button', { name: 'Reset times' }).click()
    await page.waitForFunction(element => element.value === '09', await hour.elementHandle())
    assert.equal(await readTime('start'), '09:30')
    assert.equal(await readTime('end'), '12:00')
  },
}

test('C5 families work through their published entries', async t => {
  const server = await preview({ root: fileURLToPath(root), server: { host: '127.0.0.1', port: 0 } })
  t.after(() => server.stop())
  const origin = `http://127.0.0.1:${server.server.address().port}`
  const browser = await chromium.launch()
  t.after(() => browser.close())

  for (const [family, run] of Object.entries(families)) {
    await t.test(family, async t => {
      const { page, scripts, errors } = await openPage(browser, origin, `/${family}/`)
      t.after(() => page.close())
      await run(page)
      const { raw, gzip } = await scriptSizes(scripts)
      const inline = await page.locator('script[type="module"]:not([src])').allTextContents()
      const inlineRaw = inline.reduce((total, script) => total + Buffer.byteLength(script), 0)
      const inlineGzip = inline.reduce((total, script) => total + gzipSync(script).length, 0)
      t.diagnostic(`${family}: ${raw + inlineRaw} B raw, ${gzip + inlineGzip} B gzip`)
      assert.deepEqual(errors, [])
    })
  }

  await t.test('native links and picker form fields work with JavaScript disabled', async t => {
    const date = await openPage(browser, origin, '/date-picker/', { javaScriptEnabled: false })
    const time = await openPage(browser, origin, '/time-picker/', { javaScriptEnabled: false })
    const split = await openPage(browser, origin, '/split-button/', { javaScriptEnabled: false })
    t.after(() => Promise.all([date.page.close(), time.page.close(), split.page.close()]))
    await split.page.getByRole('link', { name: 'Back to static components' }).click()
    assert.equal(new URL(split.page.url()).pathname, '/static/')
    await date.page.getByLabel('Appointment', { exact: true }).and(date.page.locator('input:visible')).fill('2026-10-22')
    assert.equal(await date.page.locator('form').evaluate(form => new FormData(form).get('date')), '2026-10-22')
    await time.page.getByLabel('Start time', { exact: true }).and(time.page.locator('input[name="start"]')).fill('17:30')
    assert.equal(await time.page.locator('form').evaluate(form => new FormData(form).get('start')), '17:30')
    await time.page.getByLabel('Dial time', { exact: true }).and(time.page.locator('input[name="dial"]')).fill('17:30:15')
    assert.equal(await time.page.locator('form').evaluate(form => new FormData(form).get('dial')), '17:30:15')
    await time.page.getByLabel('Change end time', { exact: true }).and(time.page.locator('input[name="end"]')).fill('18:30')
    assert.equal(await time.page.locator('form').evaluate(form => new FormData(form).get('end')), '18:30')
    await date.page.getByLabel('Deadline', { exact: true }).and(date.page.locator('[name="deadline"]')).fill('2026-10-22')
    assert.equal(await date.page.locator('form').evaluate(form => new FormData(form).get('deadline')), '2026-10-22')
    assert.equal(date.scripts.size + time.scripts.size + split.scripts.size, 0)
  })

  await t.test('client state gaps work through their published entries', async t => {
    const { page, errors } = await openPage(browser, origin, '/client-gaps/')
    t.after(() => page.close())
    const bold = page.getByRole('button', { name: 'Bold' })
    await bold.press('Space')
    assert.equal(await bold.getAttribute('aria-pressed'), 'true')
    await bold.click()
    assert.equal(await bold.getAttribute('aria-pressed'), 'false')
    const bookmark = page.getByRole('button', { name: 'Bookmark', exact: true })
    await bookmark.press('Enter')
    await bookmark.getByText('✓').waitFor()
    assert.equal(await bookmark.getAttribute('aria-pressed'), 'true')
    const disabledBookmark = page.getByRole('button', { name: 'Disabled bookmark' })
    assert.equal(await disabledBookmark.isDisabled(), true)
    await disabledBookmark.press('Enter')
    assert.equal(await disabledBookmark.getAttribute('aria-pressed'), 'false')

    const left = page.getByRole('button', { name: 'Left' })
    const right = page.getByRole('button', { name: 'Right' })
    await left.press('ArrowRight')
    await focusIs(right)
    await page.keyboard.press('Space')
    assert.equal(await right.getAttribute('aria-pressed'), 'true')
    assert.equal(await left.getAttribute('aria-pressed'), 'false')
    const marks = page.getByRole('group', { name: 'Marks' })
    await marks.getByRole('button', { name: 'A' }).click()
    await marks.getByRole('button', { name: 'B' }).click()
    assert.equal(await marks.getByRole('button', { pressed: true }).count(), 2)
    const run = page.getByRole('button', { name: 'Run' })
    await run.click()
    assert.equal(await run.getAttribute('aria-pressed'), null)

    const checkbox = page.getByRole('checkbox', { name: 'Accept' })
    const radio = page.getByRole('radio', { name: 'Choice' })
    await checkbox.press('Space')
    await radio.press('Space')
    for (const control of [checkbox, radio]) {
      assert.equal(await control.getAttribute('aria-invalid'), 'true')
      assert.equal(await control.getAttribute('aria-checked'), 'true')
    }

    const alerts = page.getByRole('switch', { name: 'Alerts' })
    await alerts.locator('[data-slot="switch-thumb-off-icon"]').waitFor()
    await alerts.press('Space')
    await alerts.locator('[data-slot="switch-thumb-on-icon"]').waitFor()
    await alerts.locator('[data-slot="switch-thumb-off-icon"]').waitFor({ state: 'hidden' })

    const travel = page.locator('[data-slot="chip-field"]').filter({ hasText: 'Travel' })
    const remove = travel.getByRole('button', { name: 'Remove' })
    await remove.press('Space')
    await travel.waitFor({ state: 'detached' })
    assert.equal(await page.locator('[data-slot="chip-field"]').filter({ hasText: 'Locked' }).getByRole('button', { name: 'Remove' }).isDisabled(), true)

    const title = page.getByRole('textbox', { name: 'Title' })
    await title.fill('')
    await title.pressSequentially('1234567')
    assert.equal(await title.inputValue(), '123456')
    await page.getByText('6 / 6', { exact: true }).waitFor()
    await page.getByRole('button', { name: 'Reset title' }).click()
    await page.getByText('2 / 6', { exact: true }).waitFor()

    const menuTrigger = page.getByRole('button', { name: 'Open commands' })
    await menuTrigger.press('ArrowDown')
    const submenuTrigger = page.getByRole('menuitem', { name: 'Export' })
    await focusIs(submenuTrigger)
    await page.keyboard.press('ArrowRight')
    const png = page.getByRole('menuitem', { name: 'Download PNG' })
    await focusIs(png)
    await page.keyboard.press('ArrowLeft')
    await png.waitFor({ state: 'hidden' })
    await focusIs(submenuTrigger)
    await page.keyboard.press('Escape')
    await focusIs(menuTrigger)

    const rail = page.getByRole('navigation', { name: 'Workspace' })
    const expand = rail.getByRole('button', { name: 'Expand workspace' })
    const home = rail.getByRole('link', { name: 'Home' })
    const badge = home.locator('[data-slot="navigation-rail-item-badge"]')
    assert.equal(await home.getAttribute('aria-current'), 'page')
    assert.equal(await badge.evaluate(el => getComputedStyle(el).position), 'absolute')
    assert.equal(await rail.getByRole('button', { name: 'Unavailable' }).isDisabled(), true)
    const closedWidth = await rail.evaluate(el => el.offsetWidth)
    await expand.press('Enter')
    assert.equal(await expand.getAttribute('aria-expanded'), 'true')
    await page.waitForFunction(width => document.querySelector('#workspace-rail').offsetWidth > width, closedWidth)
    assert.equal(await badge.evaluate(el => getComputedStyle(el).position), 'static')
    await focusIs(expand)
    await expand.press('Space')
    assert.equal(await expand.getAttribute('aria-expanded'), 'false')

    for (const [name, value] of [['Submit without value', ''], ['Save draft', 'save-draft']]) {
      const previousUrl = page.url()
      await Promise.all([
        page.waitForURL(url => url.href !== previousUrl),
        page.getByRole('button', { name }).click(),
      ])
      assert.deepEqual([...new URL(page.url()).searchParams], [['action', value]])
    }
    assert.deepEqual(errors, [])
  })
})

function carouselFrame(track, name) {
  return track.getByRole('group', { name, exact: true }).locator('[data-slot="carousel-item-frame"]')
}

const expressiveFamilies = {
  'app-bar': async page => {
    const centered = page.locator('header').filter({ hasText: 'Reading list' })
    const left = await centered.getByRole('button', { name: 'Back' }).boundingBox()
    const right = await centered.getByRole('button', { name: 'Share' }).boundingBox()
    const bounds = await centered.boundingBox()
    assert.ok(bounds.x + bounds.width - right.x > left.x + left.width - bounds.x)
    const title = await centered.getByText('Reading list').boundingBox()
    assert.ok(Math.abs(title.x + title.width / 2 - bounds.x - bounds.width / 2) < 1)
    assert.equal(await centered.getByText('Title prop').count(), 0)
    await page.getByRole('searchbox', { name: 'Find a book' }).fill('Birds')
    assert.equal(await page.getByText('Search title').count(), 0)

    const small = await page.locator('header').filter({ hasText: 'Library' }).first().boundingBox()
    const medium = await page.locator('#reading-pane header').boundingBox()
    const large = await page.locator('#archive-pane header').boundingBox()
    assert.deepEqual([small.height, medium.height, large.height], [64, 120, 152])
    for (const [id, text, shift] of [['reading-pane', 'Book collection', 56], ['archive-pane', 'Archive', 88]]) {
      const pane = page.locator(`#${id}`)
      const heading = pane.locator('header').getByText(text, { exact: true })
      const expandedTop = (await heading.boundingBox()).y - (await pane.boundingBox()).y
      const bar = pane.locator('header')
      const expandedColor = await bar.evaluate(el => getComputedStyle(el).backgroundColor)
      await pane.hover({ position: { x: 200, y: 200 } })
      await page.mouse.wheel(0, 200)
      await page.waitForFunction(({ id, shift }) => {
        const pane = document.getElementById(id)
        return Math.abs(pane.querySelector('header').getBoundingClientRect().top + shift - pane.getBoundingClientRect().top) < 1
      }, { id, shift })
      assert.ok((await heading.boundingBox()).y - (await pane.boundingBox()).y < expandedTop)
      assert.match(await bar.evaluate(el => getComputedStyle(el).clipPath), new RegExp(`^inset\\(${shift}px`))
      assert.notEqual(await bar.evaluate(el => getComputedStyle(el).backgroundColor), expandedColor)
      await page.mouse.wheel(0, -300)
      await page.waitForFunction(id => document.getElementById(id).scrollTop === 0, id)
      await page.waitForFunction(({ id, expandedTop }) => {
        const pane = document.getElementById(id)
        return Math.abs(pane.querySelector('[data-slot="app-bar-title"]').getBoundingClientRect().top - pane.getBoundingClientRect().top - expandedTop) < 1
      }, { id, expandedTop })
    }

    const detachedBar = await page.locator('#reading-pane header').elementHandle()
    await detachedBar.evaluate(el => el.parentElement.remove())
    await page.waitForFunction(el => !el.hasAttribute('data-scroll-bound'), detachedBar)
  },
  carousel: async page => {
    const track = name => page.getByRole('group', { name, exact: true })
    const controls = name => page.locator('[data-slot="carousel"]').filter({ has: track(name) })
    for (const name of ['uncontained', 'uncontained-multi-aspect']) {
      const viewport = track(name)
      const port = await viewport.boundingBox()
      const oak = carouselFrame(viewport, 'Oak')
      const first = await oak.boundingBox()
      const second = await carouselFrame(viewport, 'Cedar').boundingBox()
      assert.equal(first.x - port.x, 16, name)
      if (name === 'uncontained') {
        assert.equal(first.width, second.width)
      } else {
        for (const [slide, ratio] of [['Oak', 16 / 9], ['Cedar', 9 / 16], ['Birch', 1], ['Pine', 3 / 4]]) {
          const { width, height } = await carouselFrame(viewport, slide).boundingBox()
          assert.ok(Math.abs(width / height - ratio) < 0.01, slide)
        }
      }
      await viewport.evaluate(el => el.scrollBy({ left: 37, behavior: 'instant' }))
      assert.equal(await viewport.evaluate(el => el.scrollLeft), 37, name)
      const scrolled = await oak.boundingBox()
      assert.ok(scrolled.x < port.x && scrolled.x + scrolled.width > port.x, name)
      assert.equal(scrolled.width, first.width, name)
    }

    const hero = track('hero')
    const heroBounds = await hero.boundingBox()
    const featured = await carouselFrame(hero, 'Oak').boundingBox()
    const preview = await carouselFrame(hero, 'Cedar').boundingBox()
    assert.ok(featured.width > heroBounds.width / 2 && featured.x >= heroBounds.x)
    assert.ok(preview.width >= 40 && preview.width <= 56)
    assert.ok(preview.x >= featured.x + featured.width)
    assert.ok(preview.x + preview.width <= heroBounds.x + heroBounds.width)
    const labelOpacity = text => hero.getByText(text).locator('..').evaluate(el => getComputedStyle(el).opacity)
    assert.equal(await labelOpacity('Oak grove'), '1')
    assert.equal(await labelOpacity('Cedar grove'), '0')

    const centered = track('center-aligned-hero')
    const rtlPreview = await carouselFrame(centered, 'Cedar').boundingBox()
    const rtlFeatured = await carouselFrame(centered, 'Oak').boundingBox()
    assert.ok(rtlPreview.x + rtlPreview.width < rtlFeatured.x)

    const full = track('full-screen')
    const next = controls('full-screen').getByRole('button', { name: 'Next item' })
    await full.press('ArrowDown')
    await page.waitForFunction(el => el.scrollTop === el.clientHeight + 16, await full.elementHandle())
    assert.deepEqual(await carouselFrame(full, 'Cedar').boundingBox(), await full.boundingBox())
    await next.click()
    await page.waitForFunction(el => el.scrollTop === 2 * (el.clientHeight + 16), await full.elementHandle())
    assert.deepEqual(await carouselFrame(full, 'Birch').boundingBox(), await full.boundingBox())
  },
  'search-view': async page => {
    const docked = page.getByRole('dialog', { name: 'Library search' })
    const input = page.getByRole('searchbox', { name: 'Library search' })
    const form = page.locator('form')
    assert.equal(await page.getByRole('searchbox', { name: 'Disabled search' }).isDisabled(), true)
    const readonlyInput = page.getByRole('searchbox', { name: 'Read-only search' })
    await page.getByRole('search').filter({ has: readonlyInput }).getByRole('button', { name: 'Clear search' }).click()
    assert.equal(await readonlyInput.inputValue(), 'Birds')
    await input.focus()
    await docked.waitFor()
    await focusIs(input)
    assert.equal(await docked.getByRole('searchbox').count(), 0)
    const openerBounds = await input.boundingBox()
    const dockedBounds = await docked.boundingBox()
    assert.ok(dockedBounds.y >= openerBounds.y + openerBounds.height)
    assert.ok(dockedBounds.width < page.viewportSize().width)

    await form.getByRole('button', { name: 'Find books' }).waitFor()
    await input.fill('Birds')
    await form.getByRole('button', { name: 'Clear search' }).getByText('×').click()
    assert.equal(await input.inputValue(), '')
    await focusIs(input)
    await input.fill('Moss')
    await page.keyboard.press('Escape')
    await docked.waitFor({ state: 'hidden' })
    await focusIs(input)
    await input.click()
    await docked.waitFor()
    assert.equal(await input.inputValue(), 'Moss')
    await page.mouse.click(12, 12)
    await docked.waitFor({ state: 'hidden' })

    const archive = page.getByText('Search archive', { exact: true })
    const fullScreen = page.getByRole('dialog', { name: 'Archive search' })
    await archive.press('Enter')
    const archiveInput = fullScreen.getByRole('searchbox', { name: 'Archive search' })
    await focusIs(archiveInput)
    assert.equal(await archiveInput.inputValue(), 'Maps')
    const { width, height } = page.viewportSize()
    await page.waitForFunction(el => el.getBoundingClientRect().top === 0, await fullScreen.elementHandle())
    assert.deepEqual(await fullScreen.boundingBox(), { x: 0, y: 0, width, height })
    await fullScreen.getByRole('button', { name: 'Clear search' }).locator('svg').waitFor()
    await fullScreen.getByRole('link', { name: 'Browse archive' }).press('Tab')
    const close = fullScreen.getByRole('button', { name: 'Close search' })
    await focusIs(close)
    await close.press('Space')
    await fullScreen.waitFor({ state: 'hidden' })
    await focusIs(archive)

    await input.click()
    await input.fill('Forest moss')
    await Promise.all([
      page.waitForURL(url => url.searchParams.get('q') === 'Forest moss'),
      input.press('Enter'),
    ])
  },
  'expressive-variants': async page => {
    for (const [name, background, color] of [
      ['Create draft', 'rgb(234, 221, 255)', 'rgb(33, 0, 93)'],
      ['Create note', 'rgb(103, 80, 164)', 'rgb(255, 255, 255)'],
      ['Create list', 'rgb(98, 91, 113)', 'rgb(255, 255, 255)'],
      ['Create collection', 'rgb(125, 82, 96)', 'rgb(255, 255, 255)'],
    ]) {
      const fab = page.getByRole('button', { name })
      assert.deepEqual(await fab.evaluate(el => {
        const css = getComputedStyle(el)
        return [css.backgroundColor, css.color]
      }), [background, color])
    }

    const progress = name => page.getByRole('progressbar', { name })
    const wave = name => progress(name).locator('[data-slot="circular-progress-indicator"]')
    const length = path => path.evaluate(el => el.getTotalLength())
    assert.equal(await progress('Upload').getAttribute('aria-valuenow'), '42')
    assert.equal(await progress('Upload').getAttribute('aria-valuemax'), '60')
    assert.ok(await length(wave('Upload')) > 100)
    assert.equal(await progress('Sync').getAttribute('aria-valuenow'), null)
    await progress('Sync').scrollIntoViewIfNeeded()
    const initialLength = await length(wave('Sync'))
    await page.waitForFunction(
      ({ path, initialLength }) => Math.abs(path.getTotalLength() - initialLength) > 30,
      { path: await wave('Sync').elementHandle(), initialLength },
    )
    assert.equal(await wave('Sync').evaluate(el => getComputedStyle(el).strokeLinecap), 'round')
    assert.equal(await length(wave('Idle')), 0)
    assert.equal(await length(progress('Finished').locator('[data-slot="circular-progress-track"]')), 0)
    assert.equal(await progress('Download').locator('circle').count(), 2)

    const [standard, first, second] = await page.getByRole('listitem').evaluateAll(items => items.map(el => {
      const css = getComputedStyle(el)
      return [css.backgroundColor, css.borderTopLeftRadius, css.borderBottomLeftRadius, css.marginTop]
    }))
    assert.deepEqual(first.slice(1, 3), ['16px', '4px'])
    assert.deepEqual(second.slice(1), ['4px', '16px', '2px'])
    assert.notEqual(first[0], standard[0])

    const catalog = page.getByRole('navigation', { name: 'Library sections' }).getByRole('link', { name: 'Catalog' })
    assert.equal(await catalog.getAttribute('aria-current'), 'page')
    assert.equal(await catalog.locator('[data-slot="navigation-bar-item-indicator"]').innerText(), '◫')
    assert.equal(await catalog.evaluate(el => getComputedStyle(el).flexDirection), 'row')
    const viewport = page.viewportSize()
    await page.setViewportSize({ ...viewport, width: 375 })
    assert.equal(await catalog.evaluate(el => getComputedStyle(el).flexDirection), 'column')
    await page.setViewportSize(viewport)

    const railTrigger = page.getByRole('button', { name: 'Open library navigation' })
    const railDialog = page.getByRole('dialog', { name: 'Library navigation' })
    const closeRail = railDialog.getByRole('button', { name: 'Close library navigation' })
    await railTrigger.press('Enter')
    await focusIs(closeRail)
    const rail = railDialog.getByRole('navigation')
    await page.waitForFunction(el => el.getBoundingClientRect().left === 0, await rail.elementHandle())
    const railBounds = await rail.boundingBox()
    assert.equal(railBounds.x, 0)
    assert.equal(railBounds.height, viewport.height)
    assert.ok(railBounds.width > 96)
    await page.keyboard.press('Shift+Tab')
    await focusIs(rail.getByRole('link', { name: 'Catalog' }))
    await page.keyboard.press('Escape')
    await railDialog.waitFor({ state: 'hidden' })
    await focusIs(railTrigger)
    await railTrigger.click()
    await closeRail.click()
    await railDialog.waitFor({ state: 'hidden' })
    await focusIs(railTrigger)
    await railTrigger.click()
    await focusIs(closeRail)
    await page.mouse.click(viewport.width - 12, 12)
    await railDialog.waitFor({ state: 'hidden' })
    await focusIs(railTrigger)

    const tablist = page.getByRole('tablist', { name: 'Account sections' })
    const firstTab = tablist.getByRole('tab', { name: 'Overview' })
    const lastTab = tablist.getByRole('tab', { name: 'Account' })
    const start = await tablist.evaluate(el => el.scrollLeft)
    await firstTab.press('End')
    await focusIs(lastTab)
    await page.getByRole('tabpanel', { name: 'Account' }).waitFor()
    const tabBounds = await lastTab.boundingBox()
    const listBounds = await tablist.boundingBox()
    assert.ok(tabBounds.x + tabBounds.width <= listBounds.x + listBounds.width)
    assert.ok(await tablist.evaluate((el, offset) => el.scrollLeft > offset, start))

    const formatting = page.getByRole('toolbar', { name: 'Formatting' })
    const bold = formatting.getByRole('button', { name: 'Bold' })
    const italic = formatting.getByRole('button', { name: 'Italic' })
    await bold.press('ArrowRight')
    await focusIs(italic)
    await page.keyboard.press('ArrowRight')
    await focusIs(bold)
    assert.equal(await italic.getAttribute('tabindex'), '-1')
    const format = await formatting.boundingBox()
    const note = await page.getByRole('button', { name: 'Add a note' }).boundingBox()
    assert.equal(Math.round(note.x - format.x - format.width), 8)
    const editingToolbar = page.getByRole('toolbar', { name: 'Editing' })
    const undo = editingToolbar.getByRole('button', { name: 'Undo' })
    const redo = editingToolbar.getByRole('button', { name: 'Redo' })
    await undo.press('ArrowDown')
    await focusIs(redo)
    await page.keyboard.press('ArrowDown')
    await focusIs(redo)
    const editing = await editingToolbar.boundingBox()
    const revision = await page.getByRole('button', { name: 'Add a revision' }).boundingBox()
    assert.equal(Math.round(revision.y - editing.y - editing.height), 8)
  },
}

test('C6 families and variants work through their published entries', async t => {
  const server = await preview({ root: fileURLToPath(root), server: { host: '127.0.0.1', port: 0 } })
  t.after(() => server.stop())
  const origin = `http://127.0.0.1:${server.server.address().port}`
  const browser = await chromium.launch()
  t.after(() => browser.close())

  for (const [family, run] of Object.entries(expressiveFamilies)) {
    await t.test(family, async t => {
      const { page, scripts, errors } = await openPage(browser, origin, `/${family}/`)
      t.after(() => page.close())
      await run(page)
      const { raw, gzip } = await scriptSizes(scripts)
      const inline = await page.locator('script[type="module"]:not([src])').allTextContents()
      const inlineRaw = inline.reduce((total, script) => total + Buffer.byteLength(script), 0)
      const inlineGzip = inline.reduce((total, script) => total + gzipSync(script).length, 0)
      t.diagnostic(`${family}: ${raw + inlineRaw} B raw, ${gzip + inlineGzip} B gzip`)
      assert.deepEqual(errors, [])
    })
  }

  await t.test('app bar, carousel and the search link retain static behavior', async t => {
    const appBar = await openPage(browser, origin, '/app-bar/', { javaScriptEnabled: false })
    const carousel = await openPage(browser, origin, '/carousel/', { javaScriptEnabled: false })
    const search = await openPage(browser, origin, '/search-view/', { javaScriptEnabled: false })
    t.after(() => Promise.all([appBar.page.close(), carousel.page.close(), search.page.close()]))
    const bar = appBar.page.locator('#reading-pane header')
    assert.equal(await bar.evaluate(el => getComputedStyle(el).clipPath), 'none')
    await bar.getByText('Twenty titles').waitFor()
    const viewport = carousel.page.getByRole('group', { name: 'full-screen' })
    const port = await viewport.boundingBox()
    assert.equal(port.height, 380)
    assert.deepEqual(await carouselFrame(viewport, 'Oak').boundingBox(), port)
    await viewport.press('ArrowDown')
    const secondStop = port.height + 16
    const end = Date.now() + 2000
    while (Date.now() < end && await viewport.evaluate(el => el.scrollTop) !== secondStop) {
      await new Promise(resolve => setTimeout(resolve, 40))
    }
    assert.deepEqual(await carouselFrame(viewport, 'Cedar').boundingBox(), await viewport.boundingBox())
    await search.page.getByRole('searchbox', { name: 'Library search' }).fill('Forest moss')
    await Promise.all([
      search.page.waitForURL(url => url.searchParams.get('q') === 'Forest moss'),
      search.page.getByRole('button', { name: 'Find books' }).click(),
    ])
    await search.page.getByRole('link', { name: 'Search archive' }).click()
    assert.equal(new URL(search.page.url()).pathname, '/static/')
    assert.equal(appBar.scripts.size + carousel.scripts.size + search.scripts.size, 0)
  })
})
