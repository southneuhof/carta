import assert from 'node:assert/strict'
import { slot } from './fixtures.mjs'

const part = (scope, name) => scope.locator(slot(name))
const button = (scope, name) => scope.getByRole('button', { name, exact: true })
const fixture = (page, id) => page.locator(`[data-fixture="${id}"]`)
const visible = locator => locator.filter({ visible: true })
const hidden = locator => locator.waitFor({ state: 'hidden' })
const focused = locator => locator.and(locator.page().locator(':focus')).waitFor({ state: 'attached' })
const attribute = (locator, name, value) =>
  locator.and(locator.page().locator(`[${name}="${value}"]`)).waitFor({ state: 'attached' })
const output = (page, key, text) =>
  page.locator(`output[data-value="${key}"]`).getByText(text, { exact: true }).waitFor()

async function dismiss(page, surface, trigger) {
  await page.keyboard.press('Escape')
  await hidden(surface)
  await focused(trigger)
}

async function activate(trigger, surface) {
  await trigger.press('Enter')
  await surface.waitFor()
}

export const behaviors = [
  ['disabled-link', 'disabled link suppresses its callback and navigation', async page => {
    const link = page.getByRole('link', { name: 'Disabled link', exact: true })
    const href = page.url()
    assert.equal(await link.getAttribute('aria-disabled'), 'true')
    await link.dispatchEvent('click', { button: 0 })
    assert.equal(await page.locator('output[data-value="clicks"]').textContent(), '0')
    assert.equal(page.url(), href)
  }],
  ['select', 'SelectTrigger preserves aria-invalid=false semantics', async page => {
    const trigger = page.getByRole('combobox', { name: 'Delivery' })
    assert.notEqual(await trigger.getAttribute('aria-invalid'), 'true')
  }],
  ['text-field-filled', 'controlled TextField counter updates from its parent', async page => {
    const counter = part(page, 'text-field-counter')
    assert.match(await counter.innerText(), /^3\s*\/\s*20$/)
    await button(page, 'Set title').click()
    assert.equal(await page.getByRole('textbox', { name: 'Title' }).inputValue(), 'External')
    assert.match(await counter.innerText(), /^8\s*\/\s*20$/)
  }],
  ['navigation-rail', 'controlled NavigationRail moves the badge on expand and collapse', async page => {
    const rail = part(page, 'navigation-rail')
    const toggle = button(rail, 'Toggle rail')
    const iconBadge = part(rail, 'navigation-rail-item-icon-badge')
    const labelBadge = part(rail, 'navigation-rail-item-badge')
    const expanded = async () => ![null, 'false'].includes(await rail.getAttribute('data-expanded'))
    assert.equal(await expanded(), false)
    assert.equal(await iconBadge.innerText(), '42')
    await toggle.click()
    assert.equal(await expanded(), true)
    assert.equal(await labelBadge.innerText(), '42')
    await hidden(iconBadge)
    await toggle.click()
    assert.equal(await expanded(), false)
    await hidden(labelBadge)
    await iconBadge.waitFor()
  }],
  ['dialog', 'Dialog closes on Escape and restores focus', async page => {
    const trigger = button(page, 'Open dialog')
    const dialog = page.getByRole('dialog', { name: 'Review changes' })
    await activate(trigger, dialog)
    await focused(dialog.locator(':focus').or(dialog.and(page.locator(':focus'))))
    await dismiss(page, dialog, trigger)
  }],
  ['sheet-bottom', 'bottom Sheet shows its drag handle', async page => {
    await activate(button(page, 'Open bottom sheet'), page.getByRole('dialog'))
    const handle = part(page, 'sheet-handle')
    await handle.waitFor({ state: 'attached' })
    assert.equal(await handle.count(), 1)
  }],
  ['sheet-right', 'right Sheet omits the drag handle', async page => {
    await activate(button(page, 'Open right sheet'), page.getByRole('dialog'))
    assert.equal(await part(page, 'sheet-handle').count(), 0)
  }],
  ['menu', 'Menu selects by keyboard and restores focus after selection and Escape', async page => {
    const trigger = button(page, 'Actions')
    const menu = page.getByRole('menu')
    const alpha = menu.getByRole('menuitem', { name: 'Alpha' })
    const beta = menu.getByRole('menuitem', { name: 'Beta' })
    await trigger.press('ArrowDown')
    await menu.waitFor()
    await focused(alpha)
    await page.keyboard.press('ArrowDown')
    await focused(beta)
    await page.keyboard.press('Enter')
    await output(page, 'menu', 'Beta')
    await hidden(menu)
    await focused(trigger)
    await activate(trigger, menu)
    await dismiss(page, menu, trigger)
  }],
  ['select', 'Select commits by keyboard and restores focus after selection and Escape', async page => {
    const trigger = page.getByRole('combobox', { name: 'Delivery' })
    const list = page.getByRole('listbox')
    await activate(trigger, list)
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await output(page, 'select', 'beta')
    await hidden(list)
    await focused(trigger)
    await activate(trigger, list)
    await dismiss(page, list, trigger)
  }],
  ['accordion', 'Accordion arrow keys, Home and End move focus and Enter toggles content', async page => {
    const alpha = button(page, 'Alpha')
    const beta = button(page, 'Beta')
    const gamma = button(page, 'Gamma')
    const alphaPanel = page.getByText('Alpha details', { exact: true })
    const betaPanel = page.getByText('Beta details', { exact: true })
    await alphaPanel.waitFor()
    await alpha.press('ArrowDown')
    await focused(beta)
    await page.keyboard.press('End')
    await focused(gamma)
    await page.keyboard.press('ArrowUp')
    await focused(beta)
    await page.keyboard.press('Home')
    await focused(alpha)
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await betaPanel.waitFor()
    await hidden(alphaPanel)
    await page.keyboard.press('Enter')
    await hidden(betaPanel)
  }],
  ['tabs', 'Tabs arrow keys move selection and show the associated panel', async page => {
    const alpha = page.getByRole('tab', { name: 'Alpha' })
    const beta = page.getByRole('tab', { name: 'Beta' })
    const alphaPanel = page.getByRole('tabpanel', { name: 'Alpha' })
    const betaPanel = page.getByRole('tabpanel', { name: 'Beta' })
    await alphaPanel.waitFor()
    await alpha.press('ArrowRight')
    await focused(beta)
    await attribute(beta, 'aria-selected', 'true')
    await betaPanel.waitFor()
    await hidden(alphaPanel)
    await page.keyboard.press('ArrowLeft')
    await focused(alpha)
    await attribute(alpha, 'aria-selected', 'true')
    await alphaPanel.waitFor()
    await hidden(betaPanel)
  }],
  ['checkbox', 'mixed Checkbox updates its controlled value', async page => {
    const checkbox = page.getByRole('checkbox', { name: 'Mixed choice' })
    await attribute(checkbox, 'aria-checked', 'mixed')
    await checkbox.press('Space')
    await output(page, 'checkbox', 'true')
    await attribute(checkbox, 'aria-checked', 'true')
  }],
  ['switch', 'Switch updates its controlled value', async page => {
    const toggle = page.getByRole('switch', { name: 'Alerts' })
    await attribute(toggle, 'aria-checked', 'false')
    await toggle.press('Space')
    await output(page, 'switch', 'true')
    await attribute(toggle, 'aria-checked', 'true')
  }],
  ['radio-group', 'RadioGroup updates its controlled value and focus', async page => {
    const alpha = page.getByRole('radio', { name: 'Alpha' })
    const beta = page.getByRole('radio', { name: 'Beta' })
    await attribute(alpha, 'aria-checked', 'true')
    await alpha.press('ArrowRight')
    await output(page, 'radio', 'beta')
    await focused(beta)
    await attribute(beta, 'aria-checked', 'true')
    await attribute(alpha, 'aria-checked', 'false')
  }],
  ['slider', 'Slider updates the controlled value within the nonzero range', async page => {
    const slider = page.getByRole('slider', { name: 'Level' })
    const range = () => slider.evaluate(element => [
      element.getAttribute('aria-valuemin') ?? element.min,
      element.getAttribute('aria-valuemax') ?? element.max,
      element.getAttribute('aria-valuenow') ?? element.value,
    ])
    assert.deepEqual(await range(), ['10', '50', '30'])
    await slider.press('ArrowRight')
    await output(page, 'slider', '40')
    assert.deepEqual(await range(), ['10', '50', '40'])
  }],
  ['date-picker', 'DatePicker discards a canceled date and commits a confirmed date', async page => {
    const trigger = page.getByRole('button', { name: /^(?:Choose )?Meeting date(?:,|$)/i })
    const dialog = page.getByRole('dialog', { name: 'Meeting date' })
    const day = dialog.getByRole('gridcell', { name: /November 16, 2026/ })
    await activate(trigger, dialog)
    await day.click()
    await button(dialog, 'Cancel').click()
    await hidden(dialog)
    await focused(trigger)
    await output(page, 'date', '2026-11-12')
    await activate(trigger, dialog)
    await day.click()
    await button(dialog, 'OK').click()
    await hidden(dialog)
    await focused(trigger)
    await output(page, 'date', '2026-11-16')
  }],
  ['time-picker-dialog', 'TimePicker discards canceled input and commits confirmed input', async page => {
    const trigger = button(page, 'Choose time')
    const dialog = page.getByRole('dialog', { name: 'Select time' })
    const hour = dialog.getByRole('textbox', { name: 'Hour' })
    await activate(trigger, dialog)
    await hour.fill('16')
    await button(dialog, 'Cancel').click()
    await hidden(dialog)
    await focused(trigger)
    await output(page, 'time', '14:30:15')
    await activate(trigger, dialog)
    await hour.fill('16')
    await button(dialog, 'OK').click()
    await hidden(dialog)
    await focused(trigger)
    await output(page, 'time', '16:30:15')
  }],
  ['search-bar', 'SearchBar has a default clear action that clears and refocuses the input', async page => {
    const input = page.getByRole('searchbox')
    assert.equal(await input.inputValue(), 'Project')
    await button(page, 'Clear search').click()
    assert.equal(await input.inputValue(), '')
    assert.equal(await page.locator('output[data-value="search"]').textContent(), '')
    await focused(input)
  }],
  ['search-readonly', 'SearchBar keeps a readonly query when clear is requested', async page => {
    const input = page.getByRole('searchbox')
    assert.equal(await input.isEditable(), false)
    const clear = button(page, 'Clear search')
    if (await clear.isVisible() && await clear.isEnabled()) await clear.click()
    assert.equal(await input.inputValue(), 'Locked')
    await output(page, 'search', 'Locked')
  }],
  ['fab-menu', 'FabMenu opens and closes on Escape', async page => {
    const trigger = part(page, 'fab-menu-trigger')
    const item = part(page, 'fab-menu-item').filter({ hasText: 'New folder' })
    await activate(trigger, item)
    await attribute(trigger, 'aria-expanded', 'true')
    await dismiss(page, item, trigger)
    await attribute(trigger, 'aria-expanded', 'false')
  }],
  ['snackbar', 'Snackbar renders its message and dismisses it on request', async page => {
    const notice = page.getByRole('status')
    await notice.getByText('Saved', { exact: true }).waitFor()
    await button(notice, 'Dismiss notification').click()
    await hidden(notice)
  }],
  ['button-filled', 'pointer press creates one ripple and release removes it', async page => {
    const action = button(fixture(page, 'button-filled'), 'Continue')
    const ripple = part(action, 'ripple')
    assert.equal(await ripple.count(), 0)
    await action.hover()
    await page.mouse.down()
    try {
      await visible(ripple).waitFor({ state: 'attached' })
      assert.equal(await ripple.count(), 1)
    } finally {
      await page.mouse.up()
    }
    await ripple.waitFor({ state: 'detached' })
  }],
]
