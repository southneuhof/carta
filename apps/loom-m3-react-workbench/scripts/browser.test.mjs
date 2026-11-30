import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { build, preview } from 'vite'

const root = fileURLToPath(new URL('../', import.meta.url))
const desktop = { width: 1440, height: 1000 }
const mobile = { width: 375, height: 850 }
const panel = (page, id) => page.locator(`section[aria-labelledby="${id}-title"]`)
const button = (scope, name) => scope.getByRole('button', { name, exact: true })
const slot = name => `[data-slot="${name}"]`

async function attribute(locator, name, value) {
  await locator.and(locator.page().locator(`[${name}="${value}"]`)).waitFor()
}

async function focused(locator) {
  await locator.and(locator.page().locator(':focus')).waitFor()
}

async function valueAt(locator, expected) {
  const element = await locator.elementHandle()
  await locator.page().waitForFunction(
    ({ element, expected }) => (element.getAttribute('aria-valuenow') ?? element.value) === expected,
    { element, expected },
  )
  await element.dispose()
}

async function stayingFocused(opener, surface) {
  await opener.press('Enter')
  await surface.waitFor()
  const focusedDescendant = surface.locator(':focus').or(surface.and(opener.page().locator(':focus')))
  await focusedDescendant.waitFor()
  await opener.page().keyboard.press('Escape')
  await surface.waitFor({ state: 'hidden' })
  await focused(opener)
}

async function serve(t, options = {}) {
  const server = await preview({ root, preview: { host: '127.0.0.1', port: 0 }, ...options })
  t.after(() => new Promise((resolve, reject) => {
    server.httpServer.close(error => error ? reject(error) : resolve())
  }))
  return `http://127.0.0.1:${server.httpServer.address().port}/`
}

test('built Loom M3 workbench in Chromium', async t => {
  const url = process.env.LOOM_M3_REACT_WORKBENCH_URL ?? await serve(t)
  const browser = await chromium.launch()
  t.after(() => browser.close())

  async function scenario(name, run, options = {}) {
    await t.test(name, async t => {
      const page = await browser.newPage({ viewport: desktop, ...options })
      t.after(() => page.close())
      page.setDefaultTimeout(6500)
      const failures = []
      page.on('pageerror', error => failures.push(error.message))
      page.on('response', response => {
        if (response.status() >= 400 && new URL(response.url()).origin === new URL(url).origin) {
          failures.push(`${response.status()} ${response.url()}`)
        }
      })
      const response = await page.goto(url)
      assert.equal(response?.status(), 200)
      await page.getByRole('main').waitFor()
      await run(page)
      assert.deepEqual(failures, [], 'Page and asset errors')
    })
  }

  for (const viewport of [desktop, mobile]) {
    await scenario(`navigation and themes at ${viewport.width}px`, async page => {
      const menu = page.getByRole('navigation', { name: 'Workbench sections' })
      for (const section of ['Actions', 'Containment', 'Navigation', 'Selection', 'Pickers', 'Communication', 'Color', 'Typography', 'Shape', 'Elevation', 'Motion', 'State layers']) {
        const link = menu.getByRole('link', { name: section, exact: true })
        const hash = await link.getAttribute('href')
        assert.match(hash, /^#[a-z-]+$/)
        await link.click()
        assert.equal(new URL(page.url()).hash, hash)
        await attribute(link, 'aria-current', 'location')
        await page.locator(hash).waitFor()
      }
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), viewport.width)
      const theme = page.getByRole('group', { name: 'Theme mode' })
      const palette = () => page.locator('body').evaluate(element => {
        const style = getComputedStyle(element)
        return [style.backgroundColor, style.color, style.getPropertyValue('--md-sys-color-primary')]
      })
      const light = await palette()
      for (const name of ['Dark', 'Dark HC', 'Light HC', 'Light']) {
        await button(theme, name).click()
        await attribute(button(theme, name), 'aria-pressed', 'true')
        const current = await palette()
        if (name === 'Light') assert.deepEqual(current, light)
        else assert.notDeepEqual(current, light)
      }
      await page.getByLabel('Typeface').selectOption({ label: 'System UI' })
      const family = await page.locator('body').evaluate(element => getComputedStyle(element).fontFamily)
      assert.equal(family, 'system-ui, sans-serif')
    }, { viewport, reducedMotion: 'reduce' })
  }

  await scenario('button variants, toggles and one press ripple', async page => {
    const actions = panel(page, 'button')
    const sizes = await Promise.all(['xs', 'sm', 'md', 'lg', 'xl'].map(async size => {
      const element = actions.getByRole('button', { name: new RegExp(`^${size}$`, 'i') })
      return (await element.boundingBox()).height
    }))
    assert.ok(sizes.every((height, index) => !index || height > sizes[index - 1]), sizes.join(', '))
    const tones = await Promise.all(['filled', 'tonal', 'outlined', 'text'].map(variant =>
      actions.getByRole('button', { name: new RegExp(`^${variant}$`, 'i') })
        .evaluate(element => getComputedStyle(element).backgroundColor)))
    assert.notEqual(tones[0], tones[1])
    assert.equal(tones[2], 'rgba(0, 0, 0, 0)')
    assert.equal(tones[3], 'rgba(0, 0, 0, 0)')
    const pin = button(actions, 'Pin')
    await attribute(pin, 'aria-pressed', 'false')
    await pin.hover()
    await page.mouse.down()
    const ripple = pin.locator(slot('ripple'))
    await ripple.waitFor()
    assert.equal(await ripple.count(), 1)
    await page.mouse.up()
    await attribute(pin, 'aria-pressed', 'true')
    await ripple.waitFor({ state: 'detached' })
    await pin.press('Space')
    await attribute(pin, 'aria-pressed', 'false')
    assert.equal(await button(actions, 'Disabled').isDisabled(), true)
    const favorite = button(panel(page, 'icon-button'), 'Favorite')
    await favorite.press('Enter')
    await attribute(favorite, 'aria-pressed', 'true')
    await favorite.press('Enter')
    await attribute(favorite, 'aria-pressed', 'false')
  })

  await scenario('single and multiple button groups keep independent selections', async page => {
    const one = page.getByRole('group', { name: 'Standard time range' })
    const many = page.getByRole('group', { name: 'Standard text styles' })
    await attribute(button(one, 'Week'), 'aria-pressed', 'true')
    await button(one, 'Day').press('Space')
    await attribute(button(one, 'Day'), 'aria-pressed', 'true')
    await attribute(button(one, 'Week'), 'aria-pressed', 'false')
    await button(many, 'Italic').press('Space')
    await attribute(button(many, 'Italic'), 'aria-pressed', 'true')
    await attribute(button(many, 'Bold'), 'aria-pressed', 'true')
    const history = page.getByRole('group', { name: 'History actions' })
    await button(history, 'Redo').click()
    await panel(page, 'button-group').getByText('Redo · 1', { exact: true }).waitFor()
  })

  await scenario('native input value, character counter and growing textarea', async page => {
    const fields = panel(page, 'text-fields')
    const field = fields.getByRole('textbox', { name: 'Project name' })
    await field.fill('Launch planning')
    assert.equal(await field.inputValue(), 'Launch planning')
    await fields.getByText(/^15\s*\/\s*32$/).waitFor()
    const invalid = fields.getByRole('textbox', { name: 'Workspace URL' })
    await attribute(invalid, 'aria-invalid', 'true')
    assert.equal(await fields.getByRole('textbox', { name: 'Workspace ID' }).isDisabled(), true)
    const notes = panel(page, 'textareas').getByRole('textbox', { name: 'Notes' })
    const height = (await notes.boundingBox()).height
    const content = Array.from({ length: 8 }, (_, i) => `Line ${i + 1}`).join('\n')
    await notes.fill(content)
    assert.equal(await notes.inputValue(), content)
    const element = await notes.elementHandle()
    await page.waitForFunction(({ element, height }) => element.getBoundingClientRect().height > height, { element, height })
  })

  await scenario('checkbox, radio and switch keyboard state', async page => {
    const choices = panel(page, 'choice-controls')
    const shared = choices.getByRole('checkbox', { name: 'Shared folders' })
    await attribute(shared, 'aria-checked', 'mixed')
    await shared.press('Space')
    await attribute(shared, 'aria-checked', 'true')
    const required = choices.getByRole('checkbox', { name: 'Accept terms' })
    await attribute(required, 'aria-invalid', 'true')
    assert.equal(await choices.getByRole('checkbox', { name: 'Archived files' }).isDisabled(), true)
    const monthly = choices.getByRole('radio', { name: 'Monthly' })
    const yearly = choices.getByRole('radio', { name: 'Yearly' })
    await attribute(monthly, 'aria-checked', 'true')
    await monthly.press('ArrowRight')
    await focused(yearly)
    await attribute(yearly, 'aria-checked', 'true')
    await attribute(monthly, 'aria-checked', 'false')
    const toggle = choices.getByRole('switch', { name: 'Sync automatically' })
    await toggle.press('Space')
    await attribute(toggle, 'aria-checked', 'true')
    await toggle.press('Space')
    await attribute(toggle, 'aria-checked', 'false')
    assert.equal(await choices.getByRole('switch', { name: 'Offline mode' }).isDisabled(), true)
  })

  await scenario('chip filters and removable values', async page => {
    const chips = panel(page, 'chips')
    const fileType = chips.getByRole('group', { name: 'File type' })
    const stock = chips.getByRole('group', { name: 'Stock filters' })
    await button(fileType, 'Images').click()
    await attribute(button(fileType, 'Images'), 'aria-pressed', 'true')
    await attribute(button(fileType, 'All'), 'aria-pressed', 'false')
    await button(stock, 'Local').click()
    await attribute(button(stock, 'Local'), 'aria-pressed', 'true')
    await attribute(button(stock, 'Available'), 'aria-pressed', 'true')
    const guests = chips.getByRole('group', { name: 'Guests' })
    const avery = guests.getByText('Avery', { exact: true })
    const remove = guests.locator(slot('chip-field')).filter({ hasText: 'Avery' }).getByRole('button', { name: /remove/i })
    await remove.click()
    await avery.waitFor({ state: 'detached' })
    await guests.getByText('Sam', { exact: true }).waitFor()
  })

  await scenario('select and combobox commit options', async page => {
    const selection = panel(page, 'selects').getByRole('combobox', { name: 'Delivery method' })
    await selection.press('Enter')
    const express = page.getByRole('option', { name: 'Express', exact: true })
    await express.click()
    assert.match(await selection.innerText(), /Express/)
    await focused(selection)
    const city = panel(page, 'comboboxes').getByPlaceholder('Search cities')
    await city.fill('Copen')
    const option = page.getByRole('option', { name: 'Copenhagen', exact: true })
    await option.waitFor()
    assert.equal(await page.getByRole('option', { name: 'Berlin', exact: true }).isVisible(), false)
    await option.click()
    assert.equal(await city.inputValue(), 'Copenhagen')
  })

  await scenario('sliders expose changing values and keep separate range thumbs', async page => {
    const sliders = panel(page, 'sliders')
    const volume = sliders.getByRole('slider', { name: 'Volume', exact: true })
    await valueAt(volume, '4')
    await volume.press('ArrowRight')
    await valueAt(volume, '5')
    const lower = sliders.getByRole('slider', { name: 'Price 1' })
    const upper = sliders.getByRole('slider', { name: 'Price 2' })
    await lower.press('ArrowRight')
    await valueAt(lower, '25')
    await valueAt(upper, '75')
    const centered = sliders.getByRole('slider', { name: 'Audio balance' })
    await centered.press('End')
    await valueAt(centered, '100')
  })

  await scenario('dialog, sheet and popover close with Escape and restore focus', async page => {
    const surfaces = panel(page, 'surfaces')
    await stayingFocused(surfaces.getByRole('button', { name: /^basic dialog$/i }), page.getByRole('dialog', { name: 'Review changes' }))
    for (const side of ['left', 'right', 'bottom']) {
      await stayingFocused(surfaces.getByRole('button', { name: new RegExp(`^${side} sheet$`, 'i') }), page.getByRole('dialog', { name: 'Filters' }))
    }
    await stayingFocused(button(panel(page, 'popover-tooltip'), 'Project details'), page.getByRole('dialog', { name: 'Project details' }))
    await button(panel(page, 'popover-tooltip'), 'Plain tooltip').hover()
    await page.getByRole('tooltip').getByText('Copy the project link', { exact: true }).waitFor()
  })

  await scenario('accordion default, rounded state layer and group handoff', async page => {
    const accordion = panel(page, 'accordion')
    const first = button(accordion, 'Notifications')
    const second = button(accordion, 'Project access')
    const firstBody = accordion.getByText('Project members receive a weekly email summary.', { exact: true })
    const secondBody = accordion.getByText('Only project members can view files and comments.', { exact: true })
    await attribute(first, 'aria-expanded', 'true')
    await first.hover()
    const handle = await first.elementHandle()
    await page.waitForFunction(element => getComputedStyle(element, '::before').opacity === '0.08', handle)
    const corners = await first.evaluate(element => {
      const style = getComputedStyle(element, '::before')
      return [style.borderBottomLeftRadius, style.borderBottomRightRadius]
    })
    assert.deepEqual(corners, ['16px', '16px'])
    assert.equal(await first.locator(slot('accordion-trigger-icon')).evaluate(element => getComputedStyle(element).backgroundColor), 'rgba(0, 0, 0, 0)')
    await first.click()
    await attribute(first, 'aria-expanded', 'false')
    await firstBody.waitFor({ state: 'hidden' })
    await first.click()
    await attribute(first, 'aria-expanded', 'true')
    await firstBody.waitFor()
    await firstBody.evaluate(async element => {
      const panel = element.closest('[data-slot="accordion-panel"]') ?? element
      await Promise.allSettled(panel.getAnimations().map(animation => animation.finished))
    })
    const samples = await accordion.evaluate(async section => {
      const bodies = [...section.querySelectorAll('[data-slot="accordion-content"]')]
      const panels = bodies.map(element => element.closest('[data-slot="accordion-panel"]') ?? element)
      const button = section.querySelectorAll('button')[1]
      const start = panels[0].getBoundingClientRect().height
      const frames = []
      const watch = new Promise(resolve => {
        const collect = () => {
          frames.push(panels.map(element => element.getBoundingClientRect().height))
          if (frames.length < 40) requestAnimationFrame(collect)
          else resolve()
        }
        requestAnimationFrame(collect)
      })
      button.click()
      await watch
      return { start, frames }
    })
    const end = samples.frames.at(-1)[1]
    assert.ok(samples.frames.some(([a, b]) => a > 1 && a < samples.start - 1 && b > 1 && b < end - 1))
    await attribute(first, 'aria-expanded', 'false')
    await attribute(second, 'aria-expanded', 'true')
    await secondBody.waitFor()
  })

  await scenario('accordion switches immediately under reduced motion', async page => {
    const accordion = panel(page, 'accordion')
    const trigger = button(accordion, 'Project access')
    await attribute(trigger, 'aria-expanded', 'false')
    await trigger.press('Enter')
    await attribute(trigger, 'aria-expanded', 'true')
    const portion = accordion.getByText('Only project members can view files and comments.', { exact: true })
    const state = await portion.evaluate(element => {
      const panel = element.closest('[data-slot="accordion-panel"]') ?? element
      return [panel.getBoundingClientRect().height, getComputedStyle(panel).transitionDuration]
    })
    assert.ok(state[0] > 0)
    assert.equal(state[1], '0s')
  }, { reducedMotion: 'reduce' })

  await scenario('six carousel layouts have distinct frames and move on their intended axes', async page => {
    const galleries = panel(page, 'carousel')
    const track = label => galleries.getByRole('group', { name: `${label} trail photos`, exact: true })
    const frame = (gallery, name) => gallery.getByRole('group', { name, exact: true }).locator(slot('carousel-item-frame'))
    const dimensions = async (gallery, ...names) => Promise.all(names.map(name => frame(gallery, name).boundingBox()))
    const waitForMove = async (gallery, axis, before) => {
      const element = await gallery.elementHandle()
      await page.waitForFunction(({ element, axis, before }) => element[axis] > before + 1, { element, axis, before })
    }
    for (const name of ['Multi-browse', 'Hero', 'Center-aligned hero']) {
      const gallery = track(name)
      const root = gallery.locator('xpath=..')
      await root.and(page.locator('[data-enhanced]')).waitFor()
      const [large, preview] = await dimensions(gallery, 'Alpine lake', 'Forest trail')
      assert.ok(large.width > preview.width + 16, name)
      const before = await gallery.evaluate(element => element.scrollLeft)
      await gallery.press('ArrowRight')
      await waitForMove(gallery, 'scrollLeft', before)
    }
    for (const name of ['Uncontained', 'Uncontained multi-aspect ratio']) {
      const gallery = track(name)
      const [landscape, portrait, square] = await dimensions(gallery, 'Alpine lake', 'Forest trail', 'Canyon rim')
      assert.ok(Math.abs(landscape.height - portrait.height) < 1, name)
      if (name === 'Uncontained') {
        assert.equal(landscape.width, portrait.width)
      } else {
        assert.ok(landscape.width > square.width && square.width > portrait.width, name)
      }
      const before = await gallery.evaluate(element => element.scrollLeft)
      await gallery.evaluate(element => element.scrollBy({ left: 37, behavior: 'instant' }))
      await waitForMove(gallery, 'scrollLeft', before)
      assert.equal((await frame(gallery, 'Alpine lake').boundingBox()).width, landscape.width)
    }
    const full = track('Full-screen')
    const fullHeight = (await full.boundingBox()).height
    assert.ok(Math.abs((await frame(full, 'Forest trail').boundingBox()).height - fullHeight) < 1)
    const previous = await full.evaluate(element => element.scrollTop)
    await full.press('ArrowDown')
    await waitForMove(full, 'scrollTop', previous)
    assert.equal(await full.evaluate(element => element.scrollLeft), 0)
  }, { viewport: mobile, reducedMotion: 'reduce' })

  await scenario('tabs change focused selection and keyboard can reach offscreen tabs', async page => {
    const tabs = panel(page, 'tabs')
    const project = tabs.getByRole('tablist', { name: 'Project' })
    const overview = project.getByRole('tab', { name: 'Overview' })
    const files = project.getByRole('tab', { name: 'Files' })
    await attribute(overview, 'aria-selected', 'true')
    await overview.press('ArrowRight')
    await focused(files)
    await attribute(files, 'aria-selected', 'true')
    await tabs.getByRole('tabpanel', { name: 'Files' }).getByText('Project files are available to all members.').waitFor()
    const activity = tabs.getByRole('tablist', { name: 'Project activity' })
    const initial = activity.getByRole('tab', { name: 'All activity' })
    const offscreen = activity.getByRole('tab', { name: 'Archived items' })
    await initial.press('End')
    await focused(offscreen)
    await attribute(offscreen, 'aria-selected', 'true')
    const tab = await offscreen.boundingBox()
    const list = await activity.boundingBox()
    assert.ok(tab.x >= list.x - 1 && tab.x + tab.width <= list.x + list.width + 1)
  }, { viewport: mobile, reducedMotion: 'reduce' })
  await scenario('menu and context menu dispatch their selected commands', async page => {
    const menus = panel(page, 'menus')
    const trigger = button(menus, 'Standard menu')
    await trigger.press('Enter')
    const submenu = page.getByRole('menuitem', { name: 'Export as' })
    await submenu.press('ArrowRight')
    const pdf = page.getByRole('menuitem', { name: 'PDF', exact: true })
    await focused(pdf)
    await pdf.press('Enter')
    await menus.getByText('Selected Export as PDF', { exact: true }).waitFor()
    await focused(trigger)
    await menus.getByText(/right.click/i).click({ button: 'right' })
    await page.getByRole('menuitem', { name: 'Move to folder' }).click()
    await menus.getByText('Selected Move to folder', { exact: true }).waitFor()
  })

  await scenario('split button and FAB menu complete different actions', async page => {
    const split = panel(page, 'split-button')
    const primary = button(split, 'Save xs')
    await primary.press('Space')
    await split.getByText('Saves 1', { exact: true }).waitFor()
    const menu = button(split, 'More xs save options')
    await menu.press('Enter')
    await page.getByRole('menuitem', { name: 'Download', exact: true }).click()
    await split.getByText('Saves 1 · Download', { exact: true }).waitFor()
    const fab = panel(page, 'fab')
    await button(fab, 'New project').press('Enter')
    await fab.getByText('Project created', { exact: true }).waitFor()
    const create = panel(page, 'fab-menu')
    await button(create, 'Create').click()
    await create.getByText('New folder', { exact: true }).click()
    await create.getByText('Folder created', { exact: true }).waitFor()
    await create.getByText('New folder', { exact: true }).waitFor({ state: 'hidden' })
    await button(create, 'Create').waitFor()
  })

  await scenario('navigation rail and bar share the selected destination', async page => {
    const container = panel(page, 'navigation-rail')
    const rail = container.getByRole('navigation', { name: 'Project rail', exact: true })
    const bar = panel(page, 'navigation-bar').getByRole('navigation', { name: 'Project destinations', exact: true })
    await button(rail, 'Expand').click()
    await attribute(button(rail, 'Collapse'), 'aria-expanded', 'true')
    await button(rail, 'Files').press('Enter')
    await attribute(button(rail, 'Files'), 'aria-current', 'page')
    await attribute(button(bar, 'Files'), 'aria-current', 'page')
    await button(bar, 'Members').click()
    await attribute(button(rail, 'Members'), 'aria-current', 'page')
    await stayingFocused(button(container, 'Open navigation'), page.getByRole('dialog', { name: 'Project navigation' }))
    await button(rail, 'Collapse').click()
    await attribute(button(rail, 'Expand'), 'aria-expanded', 'false')
  })

  await scenario('search bar submits and both search views filter, clear, and close', async page => {
    const search = panel(page, 'search-bar')
    const query = search.getByRole('searchbox', { name: 'Search project files' })
    await query.fill('Launch')
    await query.press('Enter')
    await search.getByText('Search for “Launch”', { exact: true }).waitFor()
    await search.getByRole('button', { name: /clear/i }).click()
    assert.equal(await query.inputValue(), '')
    await search.getByText('Search for “Launch”', { exact: true }).waitFor({ state: 'detached' })

    const views = panel(page, 'search-view')
    for (const name of ['Docked search', 'Full-screen search']) {
      const opener = button(views, name)
      await opener.press('Enter')
      const dialog = page.getByRole('dialog', { name: 'Find trails' })
      const input = dialog.getByRole('searchbox')
      await focused(input)
      await input.fill('pine')
      await dialog.getByText('Pine forest walk', { exact: true }).waitFor()
      assert.equal(await dialog.getByText('Meadow path', { exact: true }).isVisible(), false)
      await input.fill('unlisted')
      await dialog.getByText('No trails found.', { exact: true }).waitFor()
      await input.press('Escape')
      await dialog.waitFor({ state: 'hidden' })
      await focused(opener)
    }
  })

  await scenario('app bar collapses on scroll and toolbar moves keyboard focus', async page => {
    const pane = panel(page, 'app-bar').getByRole('region', { name: 'Lakeside trail' })
    const header = pane.locator(slot('app-bar'))
    const initial = await header.evaluate(element => [getComputedStyle(element).clipPath, getComputedStyle(element).backgroundColor])
    await pane.hover()
    await page.mouse.wheel(0, 210)
    const element = await header.elementHandle()
    await page.waitForFunction(({ element, initial }) => {
      const style = getComputedStyle(element)
      return style.clipPath !== initial[0] && style.backgroundColor !== initial[1]
    }, { element, initial })
    const toolbar = panel(page, 'toolbar').getByRole('toolbar', { name: 'Edit selection' })
    await button(toolbar, 'Cut').press('ArrowRight')
    await focused(button(toolbar, 'Copy'))
    await button(toolbar, 'Copy').press('ArrowRight')
    await focused(button(toolbar, 'Paste'))
  })

  await scenario('date and date range pickers commit only confirmed drafts', async page => {
    const dates = panel(page, 'date-pickers')
    const docked = dates.getByRole('button', { name: /^(?:Choose )?Docked date$/i })
    const field = dates.getByLabel('Docked date', { exact: true }).and(page.locator('input'))
    await docked.press('Enter')
    const calendar = page.getByRole('dialog', { name: 'Docked date' })
    await calendar.getByRole('gridcell', { name: /November 15, 2026/ }).click()
    assert.equal(await field.inputValue(), '2026-11-12')
    await button(calendar, 'OK').click()
    await calendar.waitFor({ state: 'hidden' })
    assert.equal(await field.inputValue(), '2026-11-15')

    const modalTrigger = dates.getByRole('button', { name: /^(?:Choose )?Modal date(?:,|$)/i })
    const modal = page.getByRole('dialog', { name: 'Modal date', exact: true })
    await modalTrigger.press('Enter')
    await modal.getByRole('gridcell', { name: /November 16, 2026/ }).click()
    await button(modal, 'Cancel').click()
    await modal.waitFor({ state: 'hidden' })
    await focused(modalTrigger)
    assert.match(await modalTrigger.innerText(), /2026-11-12/)
    await modalTrigger.press('Enter')
    await modal.getByRole('gridcell', { name: /November 16, 2026/ }).click()
    await button(modal, 'OK').press('Enter')
    await modal.waitFor({ state: 'hidden' })
    assert.match(await modalTrigger.innerText(), /2026-11-16/)

    const ranges = panel(page, 'range-pickers')
    const rangeTrigger = ranges.getByRole('button', { name: /^(?:Choose )?Modal range input(?:,|$)/i })
    await rangeTrigger.press('Enter')
    const range = page.getByRole('dialog', { name: 'Modal range input', exact: true })
    await range.getByLabel(/^(?:start date|modal range input start)$/i).fill('2026-11-19')
    await range.getByLabel(/^(?:end date|modal range input end)$/i).fill('2026-11-21')
    await button(range, 'OK').click()
    await range.waitFor({ state: 'hidden' })
    assert.match(await rangeTrigger.innerText(), /2026-11-19.*2026-11-21/)
  })

  await scenario('time picker keeps seconds and separates cancel from confirmation', async page => {
    const times = panel(page, 'time-pickers')
    const opener = button(times, 'Choose time')
    const confirmation = times.getByRole('status', { name: 'Confirmed dial time' })
    const initial = await confirmation.innerText()
    const dialog = page.getByRole('dialog')
    const edit = async value => {
      await opener.press('Enter')
      await dialog.getByRole('button', { name: 'Switch to keyboard input' }).click()
      await dialog.getByRole('textbox', { name: 'Hour' }).fill(value)
    }
    await edit('16')
    await button(dialog, 'Cancel').click()
    await dialog.waitFor({ state: 'hidden' })
    assert.equal(await confirmation.innerText(), initial)
    await focused(opener)
    await edit('16')
    await button(dialog, 'OK').press('Enter')
    await dialog.waitFor({ state: 'hidden' })
    assert.equal(await confirmation.innerText(), '16:30:15')
    const scroller = times.getByRole('spinbutton', { name: 'Minute' })
    await scroller.press('ArrowUp')
    await valueAt(scroller, '31')
  })

  await scenario('snackbar renders a timed message and dispatches undo', async page => {
    const notice = panel(page, 'snackbar')
    await button(notice, 'Archive draft').press('Enter')
    await notice.getByText('Draft archived', { exact: true }).waitFor()
    await button(notice, 'Undo').click()
    await notice.getByText('Draft restored', { exact: true }).waitFor()
    await button(notice, 'Save changes').click()
    const saved = notice.getByText('Changes saved', { exact: true })
    await saved.waitFor()
    await saved.waitFor({ state: 'hidden', timeout: 6500 })
  })

  await scenario('progress, badge, card, divider and skeleton expose distinct states', async page => {
    const indicators = panel(page, 'progress-indicators')
    const linear = indicators.getByRole('progressbar', { name: 'Linear determinate' })
    await valueAt(linear, '60')
    const circle = indicators.getByRole('progressbar', { name: 'Circular wavy determinate' })
    await valueAt(circle, '65')
    const indefinite = indicators.getByRole('progressbar', { name: 'Linear indeterminate' })
    assert.equal(await indefinite.getAttribute('aria-valuenow'), null)

    const cards = panel(page, 'cards')
    const paints = await cards.getByRole('article').evaluateAll(elements => elements.map(element => {
      const style = getComputedStyle(element)
      return [style.backgroundColor, style.borderTopWidth, style.boxShadow]
    }))
    assert.equal(paints.length, 3)
    assert.equal(new Set(paints.map(JSON.stringify)).size, 3)
    assert.ok(paints.some(([, border]) => border === '1px'))

    const list = panel(page, 'list-items')
    const dividers = await list.locator(slot('divider')).or(panel(page, 'skeleton').locator(slot('divider'))).evaluateAll(elements => elements.map(element => {
      const { width, height } = element.getBoundingClientRect()
      return [width, height]
    }))
    assert.ok(dividers.some(([width, height]) => width > height + 5))
    assert.ok(dividers.some(([width, height]) => height > width + 5))
    await list.getByText('999+', { exact: true }).waitFor()
    const preferences = list.getByRole('group', { name: 'Project notifications' })
    const paused = preferences.getByRole('button', { name: /^Paused/ })
    const mentions = preferences.getByRole('button', { name: /^Mentions/ })
    await paused.press('Enter')
    await attribute(paused, 'aria-pressed', 'true')
    await attribute(mentions, 'aria-pressed', 'false')

    const skeleton = panel(page, 'skeleton').locator(slot('skeleton')).first()
    const shape = await skeleton.evaluate(element => {
      const bounds = element.getBoundingClientRect()
      return [bounds.width, bounds.height, getComputedStyle(element).borderRadius]
    })
    assert.equal(shape[0], shape[1])
    assert.notEqual(shape[2], '0px')

    const loaders = panel(page, 'loading-indicators')
    const sizes = await Promise.all(['sm', 'md', 'lg'].map(async size => {
      const item = loaders.getByRole('progressbar', { name: `Loading, ${size}`, exact: true })
      return (await item.boundingBox()).width
    }))
    assert.ok(sizes[0] < sizes[1] && sizes[1] < sizes[2])
  })
})

test('React controls submit native form values and omit disabled values', async t => {
  const outDir = await mkdtemp(join(tmpdir(), 'loom-m3-react-form-'))
  t.after(() => rm(outDir, { recursive: true }))
  await build({
    root,
    configFile: false,
    logLevel: 'error',
    build: {
      outDir,
      rolldownOptions: { input: join(root, 'scripts/form-fixture.html') },
    },
  })
  const origin = await serve(t, { configFile: false, build: { outDir } })
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: desktop })
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', error => errors.push(error.stack))
  assert.equal((await page.goto(new URL('scripts/form-fixture.html', origin).href))?.status(), 200)

  const form = page.getByRole('form', { name: 'Project settings' })
  const handle = await form.elementHandle()
  await page.waitForFunction(element => !element.checkValidity(), handle)
  await page.getByRole('textbox', { name: 'Project name' }).fill('New project')
  await page.getByRole('checkbox', { name: 'Accept terms' }).press('Space')
  await page.waitForFunction(element => element.checkValidity(), handle)
  await page.getByRole('switch', { name: 'Send digest' }).press('Space')
  await page.getByRole('radio', { name: 'Express' }).click()
  await page.getByRole('combobox', { name: 'Office' }).press('Enter')
  await page.getByRole('option', { name: 'Berlin' }).click()
  await page.getByRole('slider', { name: 'Quota' }).press('ArrowRight')
  await page.getByRole('group', { name: 'Start time' }).getByRole('textbox', { name: 'Hour' }).fill('17')

  const expected = {
    project: ['New project'],
    accepted: ['yes'],
    digest: ['weekly'],
    delivery: ['express'],
    office: ['berlin'],
    quota: ['5'],
    visit: ['2026-11-12', '2026-11-18'],
    start: ['17:15:30'],
  }
  const entries = await form.evaluate(element => [...new FormData(element)])
  const check = entries => {
    const values = new URLSearchParams(entries)
    assert.equal(values.has('unavailable'), false)
    for (const [name, value] of Object.entries(expected)) assert.deepEqual(values.getAll(name), value, name)
    assert.deepEqual([...new Set(values.keys())].sort(), Object.keys(expected).sort())
  }
  check(entries)
  await Promise.all([
    page.waitForURL(url => url.searchParams.get('project') === 'New project'),
    button(form, 'Submit settings').click(),
  ])
  check(new URL(page.url()).searchParams)
  assert.deepEqual(errors, [])
})
