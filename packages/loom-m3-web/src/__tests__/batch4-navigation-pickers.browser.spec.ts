import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import core from '@southneuhof/loom-m3-core/styles/core.css?inline'
import web from '../styles.css?inline'
import catalog from '../../CATALOG.md?raw'
import { defineAll } from '../index.js'
import '../define.js'

const style = document.createElement('style')
style.textContent = core + web
beforeEach(() => document.head.append(style))
afterEach(() => {
  document.body.replaceChildren()
  style.remove()
})

function element<K extends keyof HTMLElementTagNameMap>(tag: K) {
  const result = document.querySelector(tag)
  if (!result) throw new Error(`Missing ${tag}`)
  return result
}

function changes(host: HTMLElement, type: string) {
  const event = vi.fn()
  host.addEventListener(type, event)
  return () => event.mock.calls.map(([change]) => change.detail)
}

it('registers every public element on import and keeps its constructor across repeated registration', () => {
  const tags = [...catalog.matchAll(/`<(loom-[a-z-]+)>`/g)].map(([, tag]) => tag)
  const constructors = new Map(tags.map(tag => [tag, customElements.get(tag)]))
  expect(tags).toContain('loom-time-picker-dialog')
  defineAll()
  defineAll()
  for (const [tag, constructor] of constructors) {
    expect(constructor?.name, tag).toMatch(/^Loom.*Element$/)
    expect(document.createElement(tag).constructor, tag).toBe(constructor)
  }
})

it('moves toolbar focus past disabled controls and keeps the action outside roving focus', async () => {
  document.body.innerHTML = `
    <loom-toolbar orientation="vertical" aria-label="Editing">
      <loom-toolbar-button>Cut</loom-toolbar-button>
      <loom-toolbar-button disabled>Copy</loom-toolbar-button>
      <loom-toolbar-button>Paste</loom-toolbar-button>
      <loom-fab slot="action" aria-label="Add">+</loom-fab>
    </loom-toolbar>`
  const toolbar = page.getByRole('toolbar', { name: 'Editing' })
  const cut = toolbar.getByRole('button', { name: 'Cut' })
  const paste = toolbar.getByRole('button', { name: 'Paste' })
  await cut.click()
  await userEvent.keyboard('{ArrowDown}')
  await expect.element(paste).toHaveFocus()
  await userEvent.keyboard('{ArrowDown}')
  await expect.element(cut).toHaveFocus()
  const fab = page.getByRole('button', { name: 'Add' })
  await expect.element(fab).toBeVisible()
  expect(fab.element().closest('[data-slot="toolbar-fab"]')?.parentElement).toBe(toolbar.element().parentElement)
})

it('opens a modal rail and closes from its header toggle with focus restored', async () => {
  document.body.innerHTML = `
    <loom-navigation-rail modal aria-label="Library">
      <button slot="trigger">Open library</button>
      <button slot="header" data-rail-toggle>Close library</button>
      <loom-navigation-rail-item href="#history" active>History</loom-navigation-rail-item>
      <loom-navigation-rail-item disabled>Archive</loom-navigation-rail-item>
    </loom-navigation-rail>`
  const rail = element('loom-navigation-rail')
  const expanded = changes(rail, 'expandedchange')
  const trigger = page.getByRole('button', { name: 'Open library' })
  await trigger.click()
  const drawer = page.getByRole('dialog', { name: 'Library' })
  await expect.element(drawer.getByRole('link', { name: 'History' })).toHaveAttribute('aria-current', 'page')
  await expect.element(drawer.getByRole('button', { name: 'Archive' })).toBeDisabled()
  await drawer.getByRole('button', { name: 'Close library' }).click()
  await expect.element(drawer).not.toBeInTheDocument()
  await expect.element(trigger).toHaveFocus()
  expect(expanded()).toEqual([{ expanded: true }, { expanded: false }])
})

it('uses the navigation bar item layout at the core container breakpoint', async () => {
  document.body.innerHTML = `
    <div style="width: 720px">
      <loom-navigation-bar aria-label="Bottom navigation">
        <loom-navigation-bar-item active href="#home"><span slot="icon">H</span>Home</loom-navigation-bar-item>
      </loom-navigation-bar>
    </div>`
  const bar = element('loom-navigation-bar')
  const link = page.getByRole('link', { name: 'Home' })
  await expect.element(link).toBeVisible()
  expect(getComputedStyle(link.element()).flexDirection).toBe('column')
  bar.itemLayout = 'horizontal-medium'
  await expect.poll(() => getComputedStyle(link.element()).flexDirection).toBe('row')
  const host = link.element().closest('loom-navigation-bar-item')
  expect(host?.parentElement?.dataset.slot).toBe('navigation-bar')
  bar.parentElement!.style.width = '400px'
  await expect.poll(() => getComputedStyle(link.element()).flexDirection).toBe('column')
})

it('elevates a flexible app bar on scroll and switches to its search slot', async () => {
  document.body.innerHTML = `
    <div id="scroll" style="height: 280px; overflow: auto">
      <loom-app-bar variant="large-flexible" title="Library" subtitle="Recent items">
        <input slot="search" aria-label="Filter library">
      </loom-app-bar>
      <div style="height: 900px"></div>
    </div>`
  const appBar = element('loom-app-bar')
  const header = page.getByRole('banner')
  await expect.element(header).toHaveTextContent('Recent items')
  document.querySelector('#scroll')!.scrollTop = 220
  await expect.element(header).toHaveAttribute('data-scrolled')
  await expect.element(header).toHaveAttribute('data-collapsed')
  appBar.variant = 'search'
  await expect.element(page.getByRole('textbox', { name: 'Filter library' })).toBeVisible()
  await expect.element(header).not.toHaveTextContent('Recent items')
  appBar.variant = 'center-aligned'
  const heading = header.element().querySelector('[data-slot="app-bar-heading"]')
  if (!heading) throw new Error('Missing app bar heading')
  expect(getComputedStyle(heading).textAlign).toBe('center')
  document.querySelector('#scroll')!.scrollTop = 0
  appBar.variant = 'medium-flexible'
  await expect.poll(() => getComputedStyle(heading).gridRowStart).toBe('2')
  appBar.variant = 'small'
  expect(getComputedStyle(heading).gridRowStart).toBe('1')
})

it('advances and returns through carousel keylines and changes scroll axes with the layout', async () => {
  document.body.innerHTML = `
    <div style="width: 480px">
      <loom-carousel aria-label="Photos" layout="hero">
        <loom-carousel-item aria-label="First"><span>1</span><strong slot="label">First caption</strong></loom-carousel-item>
        <loom-carousel-item aria-label="Second"><span>2</span></loom-carousel-item>
        <loom-carousel-item aria-label="Third"><span>3</span></loom-carousel-item>
      </loom-carousel>
    </div>`
  const carousel = element('loom-carousel')
  const track = page.getByRole('group', { name: 'Photos' })
  await expect.element(track).toHaveAttribute('data-carousel-keylines')
  expect(track.element().querySelector('[data-slot="carousel-stage"] > [data-slot="carousel-item"]')).toBe(element('loom-carousel-item'))
  const previous = page.getByRole('button', { name: 'Previous item' })
  await page.getByRole('button', { name: 'Next item' }).click()
  await expect.poll(() => track.element().scrollLeft).toBeGreaterThan(10)
  await previous.click()
  await expect.poll(() => track.element().scrollLeft).toBe(0)
  for (const layout of ['center-aligned-hero', 'multi-browse'] as const) {
    carousel.layout = layout
    await expect.element(track).toHaveAttribute('data-carousel-keylines')
  }
  for (const layout of ['uncontained', 'uncontained-multi-aspect'] as const) {
    carousel.layout = layout
    await expect.element(track).not.toHaveAttribute('data-carousel-keylines')
    expect(getComputedStyle(track.element()).overflowX).toBe('auto')
  }
  carousel.layout = 'full-screen'
  await expect.poll(() => getComputedStyle(track.element()).overflowY).toBe('auto')
  expect(track.element().hasAttribute('data-carousel-keylines')).toBe(false)
})

it.each(['docked', 'full-screen'])('opens, submits, clears, and closes the %s search surface', async variant => {
  document.body.innerHTML = `
    <loom-search-view variant="${variant}" aria-label="Find files" trigger-label="Open search">
      <span slot="trailing">Files</span><button>Report.pdf</button>
    </loom-search-view>`
  const search = element('loom-search-view')
  const submitted = changes(search, 'search')
  const values = changes(search, 'valuechange')
  const open = changes(search, 'openchange')
  const field = page.getByRole('searchbox', { name: 'Find files' })
  if (variant === 'full-screen') await page.getByRole('button', { name: 'Open search' }).click()
  else await field.click()
  await expect.element(page.getByRole('button', { name: 'Report.pdf' })).toBeVisible()
  await expect.element(field).toHaveFocus()
  await field.fill('report')
  await userEvent.keyboard('{Enter}')
  expect(submitted()).toEqual([{ value: 'report' }])
  await page.getByRole('button', { name: 'Clear search' }).click()
  await expect.element(field).toHaveValue('')
  expect(values().at(-1)).toEqual({ value: '' })
  await page.getByRole('button', { name: 'Close search' }).click()
  await expect.element(page.getByRole('button', { name: 'Report.pdf' })).not.toBeInTheDocument()
  expect(open()).toEqual([{ open: true }, { open: false }])
})

async function day(date: string) {
  const selector = `ui-calendar-day[data-value="${date}"]:not([data-outside])`
  await expect.poll(() => document.querySelector(selector)).not.toBeNull()
  const cell = document.querySelector(selector)
  if (!cell) throw new Error(`Missing date ${date}`)
  return page.elementLocator(cell)
}

it.each(['inline', 'docked', 'modal'])('commits a date through the %s calendar', async mode => {
  document.body.innerHTML = `<loom-date-picker mode="${mode}" label="Start date" value="2026-05-10"></loom-date-picker>`
  const picker = element('loom-date-picker')
  const events = changes(picker, 'valuechange')
  if (mode !== 'inline') await page.getByRole('button', { name: 'Choose start date' }).click()
  await (await day('2026-05-14')).click()
  if (mode !== 'inline') {
    expect(picker.value).toBe('2026-05-10')
    await page.getByRole('button', { name: 'OK', exact: true }).click()
  }
  expect(picker.value).toBe('2026-05-14')
  expect(events()).toEqual([{ value: '2026-05-14' }])
})

it('commits two range dates together and keeps the draft until confirmation', async () => {
  document.body.innerHTML = `
    <form><loom-date-range-picker mode="modal" name="trip" label="Trip" start="2026-05-10" end="2026-05-15"></loom-date-range-picker></form>`
  const picker = element('loom-date-range-picker')
  const events = changes(picker, 'valuechange')
  await page.getByRole('button', { name: 'Choose trip' }).click()
  await (await day('2026-05-18')).click()
  await (await day('2026-05-21')).click()
  expect(new FormData(element('form')).getAll('trip')).toEqual(['2026-05-10', '2026-05-15'])
  await page.getByRole('button', { name: /^(OK|Save)$/ }).click()
  expect(new FormData(element('form')).getAll('trip')).toEqual(['2026-05-18', '2026-05-21'])
  expect(events()).toEqual([{ start: '2026-05-18', end: '2026-05-21' }])
})

it('skips incomplete weeks at the bounds and commits a full local week', async () => {
  document.body.innerHTML = `
    <loom-date-range-picker unit="week" locale="en-US" min-value="2026-05-05" max-value="2026-05-24"></loom-date-range-picker>`
  const picker = element('loom-date-range-picker')
  const events = changes(picker, 'valuechange')
  await expect.element(await day('2026-05-06')).toHaveAttribute('aria-disabled', 'true')
  await (await day('2026-05-13')).click()
  expect(events()).toEqual([{ start: '2026-05-10', end: '2026-05-16' }])
})

it('selects a date through an existing Astro calendar and keeps its input node', async () => {
  const template = document.createElement('template')
  template.innerHTML = `
    <loom-date-picker data-slot="date-picker" data-mode="inline" data-selection="date" lang="en-US">
      <div data-date-native data-date-committed><input value="2026-05-10" type="date" data-date-input name="date"></div>
      <div data-date-enhanced data-date-popup>
        <loom-sdk-slots>
          <ui-calendar mode="single" month="2026-05" default-value="2026-05-10">
            <ui-calendar-grid data-slot="date-picker-grid" data-loom-slot="date-picker-grid">
              <ui-calendar-weeks><template><ui-calendar-day data-m3-action="date-picker-cell"></ui-calendar-day></template></ui-calendar-weeks>
            </ui-calendar-grid>
          </ui-calendar>
        </loom-sdk-slots>
      </div>
    </loom-date-picker>`
  const field = template.content.querySelector('input')
  document.body.append(template.content)
  await (await day('2026-05-20')).click()
  expect(element('loom-date-picker').querySelector('input')).toBe(field)
  expect(field?.value).toBe('2026-05-20')
})

it('accepts modal date input and navigates month choices with the keyboard', async () => {
  document.body.innerHTML = `<loom-date-picker mode="modal-input" label="Start date" value="2026-05-10"></loom-date-picker>`
  const picker = element('loom-date-picker')
  await page.getByRole('button', { name: 'Choose start date' }).click()
  const dialog = page.getByRole('dialog', { name: 'Start date' })
  await dialog.getByRole('textbox', { name: 'Start date' }).fill('2026-06-10')
  await dialog.getByRole('button', { name: 'OK', exact: true }).click()
  expect(picker.value).toBe('2026-06-10')
  picker.mode = 'docked'
  await page.getByRole('button', { name: 'Choose start date' }).click()
  await page.getByRole('button', { name: 'Choose month, Jun' }).click()
  await userEvent.keyboard('{ArrowRight}{Enter}')
  await expect.element(await day('2026-07-10')).toBeVisible()
})

it('changes time through the dial, text entry, and scroll controls', async () => {
  document.body.innerHTML = `<loom-time-picker value="09:30" hour-cycle="12" label="Meeting time"></loom-time-picker>`
  const picker = element('loom-time-picker')
  const modes = changes(picker, 'modechange')
  const values = changes(picker, 'valuechange')
  const inputs = vi.fn()
  picker.addEventListener('change', inputs)
  const dial = page.getByRole('slider', { name: 'Clock hours' })
  await dial.click()
  const last = picker.value
  await userEvent.keyboard('{ArrowUp}')
  expect(picker.value).not.toBe(last)
  await page.getByRole('button', { name: 'Switch to keyboard input' }).click()
  await page.getByRole('textbox', { name: 'Hour' }).fill('11')
  await page.getByRole('textbox', { name: 'Minute' }).fill('45')
  await page.getByRole('button', { name: /PM/i }).click()
  expect(picker.value).toBe('23:45')
  expect(modes()).toEqual([{ mode: 'input' }])
  picker.mode = 'scroll'
  const minutes = page.getByRole('spinbutton', { name: 'Minute' })
  await minutes.element().focus()
  await userEvent.keyboard('{ArrowUp}')
  expect(picker.value).toBe('23:46')
  expect(values().at(-1)).toEqual({ value: '23:46' })
  expect(inputs).toHaveBeenCalled()
})

it('keeps dialog edits private until OK and discards edits on Cancel', async () => {
  document.body.innerHTML = `
    <form><loom-time-picker-dialog value="09:30" name="meeting" mode="input" hour-cycle="24" label="Meeting time">
      <button type="button" slot="trigger">Pick meeting time</button>
    </loom-time-picker-dialog></form>`
  const picker = element('loom-time-picker-dialog')
  const confirmed = changes(picker, 'confirm')
  const values = changes(picker, 'valuechange')
  const canceled = changes(picker, 'cancel')
  const trigger = page.getByRole('button', { name: 'Pick meeting time' })
  const dialog = page.getByRole('dialog', { name: 'Meeting time' })
  const minute = dialog.getByRole('textbox', { name: 'Minute' })
  await trigger.click()
  await minute.fill('45')
  expect(picker.value).toBe('09:30')
  expect(values()).toEqual([])
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect.element(trigger).toHaveFocus()
  expect(canceled()).toHaveLength(1)
  await trigger.click()
  await expect.element(minute).toHaveValue('30')
  await minute.fill('50')
  await dialog.getByRole('button', { name: 'OK' }).click()
  expect(new FormData(element('form')).get('meeting')).toBe('09:50')
  expect(values()).toEqual([{ value: '09:50' }])
  expect(confirmed()).toEqual([{ value: '09:50' }])
})

it('upgrades an Astro time dialog in place and commits its original native input', async () => {
  document.body.innerHTML = `
    <loom-time-picker-dialog data-slot="time-picker-dialog">
      <div data-time-committed><input type="time" value="08:20"></div>
      <loom-sdk-slots><ui-dialog>
        <div data-time-trigger hidden><ui-dialog-trigger><button>Legacy time</button></ui-dialog-trigger></div>
        <ui-dialog-content data-slot="dialog-content" aria-label="Legacy time" keep-mounted hidden>
          <loom-time-picker data-time-mode="input" data-hour-cycle="24">
            <div data-time-native><input type="time" value="08:20"></div>
            <div data-time-enhanced hidden><div data-time-entry hidden>
              <input aria-label="Hour"><input aria-label="Minute">
            </div></div>
            <p data-slot="time-picker-input-error" hidden></p>
          </loom-time-picker>
          <button data-time-confirm>Save time</button>
        </ui-dialog-content>
      </ui-dialog></loom-sdk-slots>
    </loom-time-picker-dialog>`
  const picker = element('loom-time-picker-dialog')
  const existing = element('ui-dialog')
  const committed = picker.querySelector<HTMLInputElement>('[data-time-committed] input')
  const open = changes(picker, 'openchange')
  await page.getByRole('button', { name: 'Legacy time' }).click()
  await page.getByRole('textbox', { name: 'Minute' }).fill('40')
  await page.getByRole('button', { name: 'Save time' }).click()
  expect(picker.querySelector('ui-dialog')).toBe(existing)
  expect(committed?.value).toBe('08:40')
  expect(open().filter(detail => Object.keys(detail).length === 1)).toEqual([{ value: true }, { value: false }])
})
