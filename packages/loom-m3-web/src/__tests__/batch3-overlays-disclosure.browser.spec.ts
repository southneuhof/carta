import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import core from '@southneuhof/loom-m3-core/styles/core.css?inline'
import web from '../styles.css?inline'
import {
  defineAccordion, defineButton, defineCombobox, defineContextMenu, defineDialog, defineMenu,
  definePopover, defineSdkSlots, defineSelect, defineSheet, defineTabs, defineTooltip,
} from '../index.js'

defineButton()
defineSdkSlots()
defineDialog()
defineSheet()
definePopover()
defineTooltip()
defineMenu()
defineContextMenu()
defineSelect()
defineCombobox()
defineTabs()
defineAccordion()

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

it('opens a fullscreen dialog from the rendered Loom button, then closes and restores focus', async () => {
  document.body.innerHTML = `
    <loom-dialog>
      <loom-dialog-trigger><loom-button>Review</loom-button></loom-dialog-trigger>
      <loom-dialog-content variant="fullscreen" show-close initial-focus="#confirm">
        <loom-dialog-header><loom-dialog-title>Review changes</loom-dialog-title></loom-dialog-header>
        <loom-dialog-description>Check the details.</loom-dialog-description>
        <loom-dialog-footer><loom-dialog-close><button id="confirm" type="button">Done</button></loom-dialog-close></loom-dialog-footer>
      </loom-dialog-content>
    </loom-dialog>`
  const root = element('loom-dialog')
  const changes = vi.fn()
  root.addEventListener('openchange', changes)
  const trigger = page.getByRole('button', { name: 'Review', exact: true })
  const dialog = page.getByRole('dialog', { name: 'Review changes' })
  await trigger.click()
  await expect.element(dialog).toBeVisible()
  expect(dialog.element().getBoundingClientRect().width).toBe(window.innerWidth)
  await expect.element(page.getByRole('button', { name: 'Done' })).toHaveFocus()
  expect(element('loom-button').querySelector('button')?.getAttribute('aria-haspopup')).toBe('dialog')
  expect(root.open).toBe(true)
  expect(root.hasAttribute('open')).toBe(true)
  await page.getByRole('button', { name: 'Close' }).click()
  await expect.element(dialog).not.toBeInTheDocument()
  await expect.element(trigger).toHaveFocus()
  await trigger.click()
  await userEvent.keyboard('{Escape}')
  await expect.element(dialog).not.toBeInTheDocument()
  expect(changes.mock.calls.map(([event]) => event.detail.open)).toEqual([true, false, true, false])
})

it('positions sheets by side and applies the Escape guard only while it is set', async () => {
  document.body.innerHTML = `
    <loom-sheet>
      <loom-sheet-trigger>Show settings</loom-sheet-trigger>
      <loom-sheet-content close-on-escape="false">
        <loom-sheet-title>Settings</loom-sheet-title>
      </loom-sheet-content>
    </loom-sheet>`
  const trigger = page.getByRole('button', { name: 'Show settings' })
  const sheet = page.getByRole('dialog', { name: 'Settings' })
  await trigger.click()
  await expect.element(sheet).toBeVisible()
  await expect.poll(() => Math.round(sheet.element().getBoundingClientRect().right)).toBe(window.innerWidth)
  await expect.element(page.getByRole('button', { name: 'Close' })).toBeVisible()
  await userEvent.keyboard('{Escape}')
  await expect.element(sheet).toBeVisible()
  await page.getByRole('button', { name: 'Close' }).click()
  await expect.element(sheet).not.toBeInTheDocument()

  const content = element('loom-sheet-content')
  content.side = 'bottom'
  content.closeOnEscape = true
  await trigger.click()
  await expect.element(sheet).toBeVisible()
  await expect.poll(() => Math.round(sheet.element().getBoundingClientRect().bottom)).toBe(window.innerHeight)
  expect(document.querySelector('[data-slot="sheet-handle"]')?.getBoundingClientRect().height).toBeGreaterThan(0)
  await expect.element(page.getByRole('button', { name: 'Close' })).not.toBeInTheDocument()
  await userEvent.keyboard('{Escape}')
  await expect.element(sheet).not.toBeInTheDocument()
})

it('matches the live popover trigger width and closes from its action', async () => {
  document.body.innerHTML = `
    <loom-popover>
      <loom-popover-trigger><loom-button>Preferences</loom-button></loom-popover-trigger>
      <loom-popover-content match-width vibrant aria-label="Preferences panel">
        <loom-popover-close>Dismiss</loom-popover-close>
      </loom-popover-content>
    </loom-popover>`
  const button = element('loom-button').querySelector('button')
  if (!button) throw new Error('Missing preferences button')
  button.style.width = '208px'
  await page.getByRole('button', { name: 'Preferences', exact: true }).click()
  const panel = page.getByRole('dialog', { name: 'Preferences panel' })
  await expect.element(panel).toBeVisible()
  await expect.poll(() => Math.round(panel.element().getBoundingClientRect().width)).toBe(208)
  button.style.width = '256px'
  await expect.poll(() => Math.round(panel.element().getBoundingClientRect().width)).toBe(256)
  await page.getByRole('button', { name: 'Dismiss' }).click()
  await expect.element(panel).not.toBeInTheDocument()
})

it('shows a plain tooltip on hover and a rich tooltip on keyboard focus', async () => {
  document.body.innerHTML = `
    <loom-tooltip-provider delay-duration="20">
      <loom-tooltip>
        <loom-tooltip-trigger><loom-button>Save</loom-button></loom-tooltip-trigger>
        <loom-tooltip-content>Save a copy</loom-tooltip-content>
      </loom-tooltip>
      <loom-tooltip>
        <loom-tooltip-trigger>Details</loom-tooltip-trigger>
        <loom-tooltip-content variant="rich">
          <span slot="title">Storage</span> Files remain on this device.
          <button slot="actions">Learn more</button>
        </loom-tooltip-content>
      </loom-tooltip>
    </loom-tooltip-provider><p>Outside the tooltips</p>`
  const save = page.getByRole('button', { name: 'Save', exact: true })
  await save.hover()
  await expect.element(page.getByRole('tooltip').getByText('Save a copy')).toBeVisible()
  await expect.element(save).toHaveAccessibleDescription('Save a copy')
  await page.getByText('Outside the tooltips').hover()
  await expect.element(page.getByRole('tooltip')).not.toBeInTheDocument()
  await userEvent.tab()
  await expect.element(save).toHaveFocus()
  await userEvent.tab()
  await expect.element(page.getByRole('button', { name: 'Details' })).toHaveFocus()
  await expect.element(page.getByRole('tooltip').getByText('Storage')).toBeVisible()
  await expect.element(page.getByRole('button', { name: 'Learn more' })).toBeVisible()
})

it('selects menu actions and manages checkboxes, radio choices, submenus, and item corners', async () => {
  document.body.innerHTML = `
    <loom-menu>
      <loom-menu-trigger><loom-button>Actions</loom-button></loom-menu-trigger>
      <loom-menu-content layout="grouped" vibrant>
        <loom-menu-group>
          <loom-menu-item>Rename</loom-menu-item>
          <loom-menu-checkbox-item checked="indeterminate">Pinned</loom-menu-checkbox-item>
          <loom-menu-sub>
            <loom-menu-sub-trigger>More</loom-menu-sub-trigger>
            <loom-menu-sub-content><loom-menu-item>Export</loom-menu-item></loom-menu-sub-content>
          </loom-menu-sub>
        </loom-menu-group>
        <loom-menu-radio-group value="one">
          <loom-menu-radio-item value="one">One column</loom-menu-radio-item>
          <loom-menu-radio-item value="two">Two columns</loom-menu-radio-item>
        </loom-menu-radio-group>
      </loom-menu-content>
    </loom-menu>`
  const actions = page.getByRole('button', { name: 'Actions' })
  const selected = vi.fn()
  element('loom-menu-item').addEventListener('select', selected)
  await actions.click()
  const rename = page.getByRole('menuitem', { name: 'Rename' })
  await rename.click()
  expect(selected).toHaveBeenCalledTimes(1)
  await expect.element(rename).not.toBeInTheDocument()
  await actions.click()
  const pinned = page.getByRole('menuitemcheckbox', { name: 'Pinned' })
  const more = page.getByRole('menuitem', { name: 'More' })
  await expect.element(page.getByRole('menu')).toHaveAttribute('data-surface', 'grouped-vibrant')
  expect(parseFloat(getComputedStyle(rename.element()).borderStartStartRadius))
    .toBeGreaterThan(parseFloat(getComputedStyle(pinned.element()).borderStartStartRadius))
  expect(parseFloat(getComputedStyle(more.element()).borderEndEndRadius))
    .toBeGreaterThan(parseFloat(getComputedStyle(pinned.element()).borderEndEndRadius))
  await expect.element(pinned).toHaveAttribute('aria-checked', 'mixed')
  await pinned.click()
  await expect.element(pinned).not.toBeInTheDocument()
  await actions.click()
  await expect.element(pinned).toHaveAttribute('aria-checked', 'true')
  const radio = page.getByRole('menuitemradio', { name: 'Two columns' })
  await radio.click()
  await expect.element(radio).not.toBeInTheDocument()
  await actions.click()
  await expect.element(radio).toHaveAttribute('aria-checked', 'true')
  await expect.element(page.getByRole('menuitemradio', { name: 'One column' })).toHaveAttribute('aria-checked', 'false')
  await more.hover()
  await expect.element(page.getByRole('menuitem', { name: 'Export' })).toBeVisible()
})

it('opens a context menu on right click and runs the selected action', async () => {
  document.body.innerHTML = `
    <loom-context-menu>
      <loom-context-menu-trigger><p>Canvas</p></loom-context-menu-trigger>
      <loom-context-menu-content><loom-context-menu-item>Copy region</loom-context-menu-item></loom-context-menu-content>
    </loom-context-menu>`
  const action = vi.fn()
  element('loom-context-menu-item').addEventListener('select', action)
  await page.getByText('Canvas').click({ button: 'right' })
  await page.getByRole('menuitem', { name: 'Copy region' }).click()
  expect(action).toHaveBeenCalledTimes(1)
  await expect.element(page.getByRole('menu')).not.toBeInTheDocument()
})

it.each([
  ['loom-select', 'ui-select'],
  ['loom-combobox', 'ui-combobox'],
] as const)('forwards the form attribute from %s to %s', (hostTag, rootTag) => {
  document.body.innerHTML = `<form id="my-form"></form><${hostTag} form="my-form"></${hostTag}>`
  const host = element(hostTag)
  const root = host.querySelector(rootTag)
  expect(root?.getAttribute('form')).toBe('my-form')
  host.removeAttribute('form')
  expect(root?.getAttribute('form')).toBeNull()
})

it('updates a select field and its form value and renders both field variants', async () => {
  document.body.innerHTML = `
    <form>
      <loom-select name="destination" required>
        <loom-select-trigger label="Destination" placeholder="Choose a city" supporting-text="Used for delivery"></loom-select-trigger>
        <loom-select-content>
          <loom-select-group><loom-select-label>Cities</loom-select-label>
            <loom-select-item value="paris">Paris</loom-select-item>
            <loom-select-item value="rome">Rome</loom-select-item>
          </loom-select-group>
        </loom-select-content>
      </loom-select>
    </form>`
  const root = element('loom-select')
  const trigger = page.getByRole('combobox', { name: 'Destination' })
  const field = element('loom-select-trigger')
  const values = vi.fn()
  root.addEventListener('valuechange', values)
  await expect.element(trigger).toHaveTextContent('Choose a city')
  await expect.element(trigger).toHaveAccessibleDescription('Used for delivery')
  expect(document.querySelector('[data-slot="select-outline"]')?.getBoundingClientRect().height).toBeGreaterThan(0)
  await trigger.click()
  await page.getByRole('option', { name: 'Rome' }).click()
  await expect.element(trigger).toHaveTextContent('Rome')
  expect(root.value).toBe('rome')
  expect(new FormData(element('form')).get('destination')).toBe('rome')
  expect(values).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ detail: { value: 'rome' } }))
  field.variant = 'filled'
  expect(document.querySelector('[data-slot="select-indicator"]')?.getBoundingClientRect().width).toBeGreaterThan(0)
  expect(document.querySelector('[data-slot="select-outline"]')).toBeNull()
})

it('filters combobox options as the user types, selects a result, and clears the value', async () => {
  document.body.innerHTML = `
    <loom-combobox reset-model-value-on-clear open-on-click>
      <loom-combobox-anchor>
        <loom-combobox-input aria-label="Fruit" placeholder="Search"></loom-combobox-input>
        <loom-combobox-trigger></loom-combobox-trigger>
        <loom-combobox-cancel></loom-combobox-cancel>
      </loom-combobox-anchor>
      <loom-combobox-content>
        <loom-combobox-item value="apple">Apple</loom-combobox-item>
        <loom-combobox-item value="banana">Banana</loom-combobox-item>
      </loom-combobox-content>
    </loom-combobox>`
  const root = element('loom-combobox')
  const queries = vi.fn()
  root.addEventListener('querychange', queries)
  const input = page.getByRole('combobox', { name: 'Fruit' })
  await input.click()
  await expect.element(page.getByRole('option', { name: 'Banana' })).toBeVisible()
  await input.fill('app')
  await expect.element(page.getByRole('option', { name: 'Banana' })).not.toBeInTheDocument()
  expect(queries).toHaveBeenLastCalledWith(expect.objectContaining({ detail: { query: 'app' } }))
  await page.getByRole('option', { name: 'Apple' }).click()
  await expect.element(input).toHaveValue('Apple')
  expect(root.value).toBe('apple')
  await page.getByRole('button', { name: 'Clear' }).click()
  await expect.element(input).toHaveValue('')
  expect(root.value).toBeNull()
})

it('switches tabs by click and arrow keys, scrolling to the focused tab and changing the indicator variant', async () => {
  document.body.innerHTML = `
    <loom-tabs default-value="summary" style="display:block;width:188px">
      <loom-tabs-list scrollable>
        <loom-tabs-trigger value="summary">Account summary</loom-tabs-trigger>
        <loom-tabs-trigger value="activity">Recent activity</loom-tabs-trigger>
        <loom-tabs-trigger value="billing">Billing history</loom-tabs-trigger>
      </loom-tabs-list>
      <loom-tabs-content value="summary">Summary panel</loom-tabs-content>
      <loom-tabs-content value="activity">Activity panel</loom-tabs-content>
      <loom-tabs-content value="billing">Billing panel</loom-tabs-content>
    </loom-tabs>`
  const activity = page.getByRole('tab', { name: 'Recent activity' })
  const billing = page.getByRole('tab', { name: 'Billing history' })
  const indicator = element('ui-tabs-indicator')
  const root = element('loom-tabs')
  await expect.element(page.getByRole('tabpanel')).toHaveTextContent('Summary panel')
  await activity.click()
  await expect.element(page.getByRole('tabpanel')).toHaveTextContent('Activity panel')
  await userEvent.keyboard('{ArrowRight}')
  await expect.element(billing).toHaveFocus()
  await expect.element(page.getByRole('tabpanel')).toHaveTextContent('Billing panel')
  expect(root.value).toBe('billing')
  expect(page.getByRole('tablist').element().scrollLeft).toBeGreaterThan(0)
  expect(getComputedStyle(indicator).height).toBe('3px')
  root.variant = 'secondary'
  expect(getComputedStyle(indicator).height).toBe('2px')
})

it('expands one accordion item at a time in single mode and keeps both expanded in multiple mode', async () => {
  const items = `
    <loom-accordion-item value="first"><loom-accordion-trigger>First</loom-accordion-trigger><loom-accordion-content>First answer</loom-accordion-content></loom-accordion-item>
    <loom-accordion-item value="second"><loom-accordion-trigger>Second</loom-accordion-trigger><loom-accordion-content>Second answer</loom-accordion-content></loom-accordion-item>`
  document.body.innerHTML = `<loom-accordion default-value="first">${items}</loom-accordion>`
  const first = page.getByRole('button', { name: 'First', exact: true })
  const second = page.getByRole('button', { name: 'Second', exact: true })
  const firstAnswer = page.getByText('First answer')
  const secondAnswer = page.getByText('Second answer')
  await expect.element(firstAnswer).toBeVisible()
  await second.click()
  await expect.element(firstAnswer).not.toBeVisible()
  await expect.element(secondAnswer).toBeVisible()
  await userEvent.keyboard('{ArrowUp}')
  await expect.element(first).toHaveFocus()
  await second.click()
  await expect.element(secondAnswer).not.toBeVisible()

  document.body.innerHTML = `<loom-accordion type="multiple">${items}</loom-accordion>`
  await first.click()
  await second.click()
  await expect.element(firstAnswer).toBeVisible()
  await expect.element(secondAnswer).toBeVisible()
  expect(element('loom-accordion').value).toEqual(['first', 'second'])
  await first.click()
  await expect.element(firstAnswer).not.toBeVisible()
  await expect.element(secondAnswer).toBeVisible()
})

it('opens and dismisses an Astro-rendered sheet through the existing SDK surface', async () => {
  document.body.innerHTML = `
    <loom-sdk-slots>
      <ui-dialog data-loom-slot="sheet">
        <ui-dialog-trigger><button type="button">Open Astro settings</button></ui-dialog-trigger>
        <ui-dialog-backdrop data-loom-slot="sheet-overlay" hidden></ui-dialog-backdrop>
        <ui-dialog-content data-loom-slot="sheet-content" data-side="right" hidden>
          <loom-sheet-content data-close-escape="false">
            <ui-dialog-title data-loom-slot="sheet-title">Astro settings</ui-dialog-title>
          </loom-sheet-content>
        </ui-dialog-content>
      </ui-dialog>
    </loom-sdk-slots>`
  const sheet = page.getByRole('dialog', { name: 'Astro settings' })
  await page.getByRole('button', { name: 'Open Astro settings' }).click()
  await expect.element(sheet).toBeVisible()
  await userEvent.keyboard('{Escape}')
  await expect.element(sheet).toBeVisible()
  element('loom-sheet-content').dataset.closeEscape = 'true'
  await userEvent.keyboard('{Escape}')
  await expect.element(sheet).not.toBeInTheDocument()
})

it('keeps a selected combobox object when clearing only the query', async () => {
  document.body.innerHTML = `
    <loom-combobox open-on-click>
      <loom-combobox-anchor>
        <loom-combobox-input aria-label="Office"></loom-combobox-input>
        <loom-combobox-cancel></loom-combobox-cancel>
      </loom-combobox-anchor>
      <loom-combobox-content>
        <loom-combobox-item text-value="South office">South office</loom-combobox-item>
        <loom-combobox-item text-value="North office">North office</loom-combobox-item>
      </loom-combobox-content>
    </loom-combobox>`
  const choice = { code: 'N' }
  const root = element('loom-combobox')
  const [south, north] = root.querySelectorAll('loom-combobox-item')
  south.value = { code: 'S' }
  north.value = choice
  const input = page.getByRole('combobox', { name: 'Office' })
  await input.click()
  await page.getByRole('option', { name: 'North office' }).click()
  await expect.element(input).toHaveValue('North office')
  expect(root.value).toBe(choice)
  await page.getByRole('button', { name: 'Clear' }).click()
  await expect.element(input).toHaveValue('')
  expect(root.value).toBe(choice)
})

it('distinguishes a numeric tab value from the same text in an attribute', async () => {
  document.body.innerHTML = `
    <loom-tabs default-value="1">
      <loom-tabs-list>
        <loom-tabs-trigger value="1">Text key</loom-tabs-trigger>
        <loom-tabs-trigger id="number-tab">Number key</loom-tabs-trigger>
      </loom-tabs-list>
      <loom-tabs-content value="1">Text panel</loom-tabs-content>
      <loom-tabs-content id="number-panel">Number panel</loom-tabs-content>
    </loom-tabs>`
  const tabs = element('loom-tabs')
  const numberTab = tabs.querySelectorAll('loom-tabs-trigger')[1]
  const numberPanel = tabs.querySelectorAll('loom-tabs-content')[1]
  if (!numberTab || !numberPanel) throw new Error('Missing numeric tab')
  numberTab.value = 1
  numberPanel.value = 1
  await expect.element(page.getByRole('tabpanel')).toHaveTextContent('Text panel')
  await page.getByRole('tab', { name: 'Number key' }).click()
  await expect.element(page.getByRole('tabpanel')).toHaveTextContent('Number panel')
  expect(tabs.value).toBe(1)
  tabs.value = '1'
  await expect.element(page.getByRole('tabpanel')).toHaveTextContent('Text panel')
})
