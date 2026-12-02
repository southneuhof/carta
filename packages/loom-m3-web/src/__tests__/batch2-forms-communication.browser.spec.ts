import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import core from '@southneuhof/loom-m3-core/styles/core.css?inline'
import web from '../styles.css?inline'
import {
  defineCheckbox, defineChipGroup, defineLoadingIndicator, defineProgress, defineRadioGroup,
  defineSearchBar, defineSlider, defineSnackbar, defineSwitch, defineTextarea, defineTextField,
} from '../index.js'

defineCheckbox()
defineChipGroup()
defineLoadingIndicator()
defineProgress()
defineRadioGroup()
defineSearchBar()
defineSlider()
defineSnackbar()
defineSwitch()
defineTextarea()
defineTextField()

const sheet = document.createElement('style')
sheet.textContent = core + web

beforeEach(() => document.head.append(sheet))
afterEach(() => {
  document.body.replaceChildren()
  sheet.remove()
})

function element<K extends keyof HTMLElementTagNameMap>(tag: K) {
  const result = document.querySelector(tag)
  if (!result) throw new Error(`Missing ${tag}`)
  return result
}

it('floats a field label on focus and submits live input values with an accessible error', async () => {
  document.body.innerHTML = `
    <form>
      <loom-text-field label="Title" name="title" suffix="!" supporting-text="Keep it short" error-text="Use a new title" max-length="12" show-counter></loom-text-field>
      <button type="reset">Reset</button>
    </form>
  `
  const field = element('loom-text-field')
  const title = page.getByRole('textbox', { name: 'Title' })
  const values = vi.fn()
  const change = vi.fn()
  field.addEventListener('valuechange', values)
  field.addEventListener('change', change)
  expect(field.hasAttribute('data-floated')).toBe(false)
  await title.click()
  expect(field.hasAttribute('data-floated')).toBe(true)
  await userEvent.keyboard('Rain')
  await expect.element(title).toHaveAttribute('aria-invalid', 'true')
  await expect.element(title).toHaveAccessibleDescription('Use a new title')
  await expect.element(page.getByText('4/12')).toBeVisible()
  expect(values).toHaveBeenLastCalledWith(expect.objectContaining({ detail: { value: 'Rain' } }))
  expect(new FormData(element('form')).get('title')).toBe('Rain')
  await userEvent.tab()
  expect(change).toHaveBeenCalledTimes(1)
  await page.getByRole('button', { name: 'Reset' }).click()
  await expect.element(title).toHaveValue('')
  await expect.poll(() => field.hasAttribute('data-floated')).toBe(false)
})

it('grows a textarea with multiline content and shrinks it after a form reset', async () => {
  document.body.innerHTML = '<form><loom-textarea label="Notes" name="notes" rows="2" auto-resize value="Hi" max-length="80" show-counter></loom-textarea><button type="reset">Reset</button></form>'
  const notes = page.getByRole('textbox', { name: 'Notes' })
  const initialHeight = notes.element().getBoundingClientRect().height
  const content = 'one\ntwo\nthree\nfour\nfive\nsix'
  await notes.fill(content)
  expect(notes.element().getBoundingClientRect().height).toBeGreaterThan(initialHeight)
  await expect.element(page.getByText('27/80')).toBeVisible()
  expect(new FormData(element('form')).get('notes')).toBe(content)
  await page.getByRole('button', { name: 'Reset' }).click()
  await expect.element(notes).toHaveValue('Hi')
  await expect.poll(() => notes.element().getBoundingClientRect().height).toBe(initialHeight)
  await expect.element(page.getByText('2/80')).toBeVisible()
})

it('moves a mixed checkbox to checked, submits its value, and restores mixed on reset', async () => {
  document.body.innerHTML = '<form><loom-checkbox name="stock" value="all" indeterminate>In stock</loom-checkbox><button type="reset">Reset</button></form>'
  const box = page.getByRole('checkbox', { name: 'In stock' })
  const change = vi.fn()
  const checkbox = element('loom-checkbox')
  checkbox.addEventListener('checkedchange', change)
  await expect.element(box).toHaveAttribute('aria-checked', 'mixed')
  expect(new FormData(element('form')).has('stock')).toBe(false)
  await page.getByText('In stock', { exact: true }).click()
  await expect.element(box).toBeChecked()
  expect(checkbox.checked).toBe(true)
  expect(change).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ detail: { checked: true } }))
  expect(new FormData(element('form')).get('stock')).toBe('all')
  await page.getByRole('button', { name: 'Reset' }).click()
  await expect.element(box).toHaveAttribute('aria-checked', 'mixed')
  expect(checkbox.checked).toBe('indeterminate')
})

it('selects a radio with an arrow key and submits and resets the group value', async () => {
  document.body.innerHTML = `
    <form>
      <loom-radio-group aria-label="Delivery" name="speed" orientation="horizontal" default-value="slow" required>
        <loom-radio-group-item value="slow" label="Standard"></loom-radio-group-item>
        <loom-radio-group-item value="fast">Express</loom-radio-group-item>
      </loom-radio-group>
      <button type="reset">Reset</button>
    </form>
  `
  const group = element('loom-radio-group')
  const standard = page.getByRole('radio', { name: 'Standard' })
  const express = page.getByRole('radio', { name: 'Express' })
  const change = vi.fn()
  group.addEventListener('valuechange', change)
  const delivery = page.getByRole('radiogroup', { name: 'Delivery' })
  await expect.element(delivery).toBeVisible()
  expect(getComputedStyle(delivery.element()).flexDirection).toBe('row')
  await expect.element(standard).toBeChecked()
  await standard.click()
  await userEvent.keyboard('{ArrowDown}')
  await expect.element(standard).toBeChecked()
  await userEvent.keyboard('{ArrowRight}')
  await expect.element(express).toBeChecked()
  expect(group.value).toBe('fast')
  expect(change).toHaveBeenLastCalledWith(expect.objectContaining({ detail: { value: 'fast' } }))
  expect(new FormData(element('form')).get('speed')).toBe('fast')
  group.disabled = true
  expect(new FormData(element('form')).has('speed')).toBe(false)
  group.disabled = false
  await page.getByRole('button', { name: 'Reset' }).click()
  await expect.element(standard).toBeChecked()
})

it('toggles a switch with Enter, updates its projected icon, and submits its value', async () => {
  document.body.innerHTML = '<form><loom-switch label="Notifications" name="notify" value="yes" show-icons><span slot="thumb-on-icon">On</span></loom-switch><button type="reset">Reset</button></form>'
  const control = page.getByRole('switch', { name: 'Notifications' })
  const toggle = element('loom-switch')
  const change = vi.fn()
  toggle.addEventListener('checkedchange', change)
  await expect.element(control).toHaveAttribute('aria-checked', 'false')
  await userEvent.tab()
  await userEvent.keyboard('{Enter}')
  await expect.element(control).toHaveAttribute('aria-checked', 'true')
  await expect.element(page.getByText('On', { exact: true })).toBeVisible()
  expect(change).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ detail: { checked: true } }))
  expect(new FormData(element('form')).get('notify')).toBe('yes')
  await page.getByRole('button', { name: 'Reset' }).click()
  await expect.element(control).toHaveAttribute('aria-checked', 'false')
  expect(toggle.checked).toBe(false)
})

it('updates single and multiple chip selections and honors cancelable removal', async () => {
  document.body.innerHTML = `
    <loom-chip-group aria-label="Topics" selection="single" value="a">
      <loom-chip value="a" variant="filter">Arts</loom-chip>
      <loom-chip value="b" variant="filter" removable>Books</loom-chip>
    </loom-chip-group>
  `
  const group = element('loom-chip-group')
  const books = page.getByRole('button', { name: 'Books' })
  const arts = page.getByRole('button', { name: 'Arts' })
  const remove = page.getByRole('button', { name: 'Remove' })
  const change = vi.fn()
  group.addEventListener('valuechange', change)
  await expect.element(arts).toHaveAttribute('aria-pressed', 'true')
  await books.click()
  await expect.element(arts).toHaveAttribute('aria-pressed', 'false')
  expect(group.value).toBe('b')

  group.selection = 'multiple'
  await arts.click()
  expect(group.value).toEqual(['b', 'a'])
  group.disabled = true
  await expect.element(remove).toBeDisabled()
  group.disabled = false
  group.addEventListener('remove', event => event.preventDefault(), { once: true })
  await remove.click()
  await expect.element(books).toBeVisible()
  await remove.click()
  await expect.element(books).not.toBeInTheDocument()
  expect(change).toHaveBeenLastCalledWith(expect.objectContaining({ detail: { value: ['a'] } }))
})

it('moves a range thumb by keyboard and updates stops and the visible value indicator', async () => {
  document.body.innerHTML = '<form style="width: 400px"><loom-slider aria-label="Price" value="[20,80]" name="price" step="20" size="sm" show-stops></loom-slider><button type="reset">Reset</button></form>'
  const slider = element('loom-slider')
  const lower = page.getByRole('slider', { name: 'Price 1' })
  const change = vi.fn()
  slider.addEventListener('valuechange', change)
  await expect.element(page.getByRole('slider', { name: 'Price 2' })).toHaveValue('80')
  await userEvent.tab()
  await userEvent.keyboard('{ArrowRight}')
  await expect.element(lower).toHaveValue('40')
  await expect.element(page.getByText('40', { exact: true })).toBeVisible()
  expect(change).toHaveBeenLastCalledWith(expect.objectContaining({ detail: { value: [40, 80] } }))
  expect(new FormData(element('form')).get('price')).toBe('40/80')
  expect([...slider.querySelectorAll<HTMLElement>('[data-slot="slider-stop"][data-active]')].map(stop => stop.dataset.value)).toEqual(['40', '60', '80'])
  await page.getByRole('button', { name: 'Reset' }).click()
  await expect.element(lower).toHaveValue('20')
  slider.setAttribute('value', '40,60')
  await expect.element(lower).toHaveValue('40')
  await expect.element(page.getByRole('slider', { name: 'Price 2' })).toHaveValue('60')
})

it('draws the centered range between midpoint and thumb on both sides', async () => {
  document.body.innerHTML = '<div style="width: 400px"><loom-slider aria-label="Balance" value="20" step="10" centered></loom-slider></div>'
  const slider = element('loom-slider')
  const track = slider.querySelector('[data-slot="slider-track"]')!
  const range = slider.querySelector('[data-slot="slider-range"]')!
  const trackBox = track.getBoundingClientRect()
  expect(range.getBoundingClientRect().left - trackBox.left).toBeCloseTo(80)
  expect(range.getBoundingClientRect().width).toBeCloseTo(120)
  slider.value = [90]
  await expect.element(page.getByRole('slider', { name: 'Balance' })).toHaveValue('90')
  expect(range.getBoundingClientRect().left - trackBox.left).toBeCloseTo(200)
  expect(range.getBoundingClientRect().width).toBeCloseTo(160)
  slider.value = [20]
  await expect.element(page.getByRole('slider', { name: 'Balance' })).toHaveValue('20')
  expect(range.getBoundingClientRect().width).toBeCloseTo(120)
})

it('shows declarative and pre-rendered snackbars and dismisses each through its existing action', async () => {
  document.body.innerHTML = `
    <loom-snackbar message="Saved" action-label="Undo" closable duration="0" open></loom-snackbar>
    <loom-snackbar data-slot="snackbar" data-duration="0" hidden role="status">
      <div data-slot="snackbar-message">Astro message</div>
      <button type="button" data-slot="snackbar-action">Astro action</button>
    </loom-snackbar>
  `
  const [native, astro] = document.querySelectorAll('loom-snackbar')
  if (!native || !astro) throw new Error('Missing snackbars')
  const nativeActions = vi.fn()
  const astroActions = vi.fn()
  const action = astro.querySelector('button')
  native.addEventListener('action', nativeActions)
  astro.addEventListener('action', astroActions)
  expect(getComputedStyle(native).display).toBe('flex')
  expect(getComputedStyle(astro).display).toBe('none')

  await page.getByRole('button', { name: 'Undo' }).click()
  expect(nativeActions).toHaveBeenCalledTimes(1)
  expect(native.open).toBe(false)
  const close = vi.fn()
  native.addEventListener('close', close)
  native.open = true
  await page.getByRole('button', { name: 'Dismiss notification' }).click()
  expect(close).toHaveBeenCalledTimes(1)

  astro.hidden = false
  expect(astro.querySelector('button')).toBe(action)
  await page.getByRole('button', { name: 'Astro action' }).click()
  expect(astroActions).toHaveBeenCalledTimes(1)
  expect(getComputedStyle(astro).display).toBe('none')

  astro.dataset.duration = '30'
  astro.hidden = false
  await expect.poll(() => astro.hidden).toBe(true)
})

it('renders the loading shape and updates determinate progress and wave geometry', async () => {
  document.body.innerHTML = `
    <loom-loading-indicator contained size="lg" label="Loading report"></loom-loading-indicator>
    <loom-circular-progress aria-label="Import" value="40" size="32"></loom-circular-progress>
    <loom-linear-progress aria-label="Export" wavy value="25"></loom-linear-progress>
  `
  const loading = page.getByRole('progressbar', { name: 'Loading report' })
  const shape = loading.element().querySelector('svg')!
  expect(getComputedStyle(shape).animationName).toBe('loom-loading-rotate')
  expect(loading.element().getBoundingClientRect().width).toBeGreaterThan(shape.getBoundingClientRect().width)

  const circular = element('loom-circular-progress')
  const circle = page.getByRole('progressbar', { name: 'Import' })
  await expect.element(circle).toHaveAttribute('aria-valuenow', '40')
  expect(circle.element().getBoundingClientRect().width).toBe(32)
  circular.wavy = true
  expect(circle.element().querySelector('[data-slot="circular-progress-indicator"]')?.getAttribute('d')).toMatch(/Q/)
  circular.value = null
  await expect.element(circle).not.toHaveAttribute('aria-valuenow')

  const linear = page.getByRole('progressbar', { name: 'Export' })
  const indicator = linear.element().querySelector('[data-slot="linear-progress-indicator"]')!
  expect(getComputedStyle(linear.element()).height).toBe('10px')
  expect(indicator.getBoundingClientRect().width / linear.element().getBoundingClientRect().width).toBeCloseTo(0.25)
  element('loom-linear-progress').value = null
  expect(getComputedStyle(indicator).animationName).toBe('m3-linear-slide')
})

it('searches with Enter and clears without losing field focus or submitting the enclosing form', async () => {
  document.body.innerHTML = '<form><loom-search-bar aria-label="Catalog" name="q" value="clay"></loom-search-bar></form>'
  const host = element('loom-search-bar')
  const search = page.getByRole('searchbox', { name: 'Catalog' })
  const query = vi.fn()
  const values = vi.fn()
  const submit = vi.fn((event: Event) => event.preventDefault())
  host.addEventListener('search', query)
  host.addEventListener('valuechange', values)
  element('form').addEventListener('submit', submit)
  await search.fill('paper')
  await userEvent.keyboard('{Enter}')
  expect(query).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ detail: { value: 'paper' } }))
  expect(submit).not.toHaveBeenCalled()
  await page.getByRole('button', { name: 'Clear search' }).click()
  await expect.element(search).toHaveFocus()
  await expect.element(search).toHaveValue('')
  expect(values).toHaveBeenLastCalledWith(expect.objectContaining({ detail: { value: '' } }))
  await expect.element(page.getByRole('button', { name: 'Clear search' })).not.toBeInTheDocument()
})
