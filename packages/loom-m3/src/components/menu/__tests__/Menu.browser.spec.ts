import { expect, it, vi } from 'vitest'
import { commands, page, userEvent } from 'vitest/browser'
import { h, ref } from 'vue'
import {
  ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger,
  Menu, MenuCheckboxItem, MenuContent, MenuGroup, MenuItem, MenuRadioGroup, MenuRadioItem, MenuTrigger,
} from '@southneuhof/loom-m3'
import { mount } from '../../__tests__/mount'

declare module 'vitest/browser' {
  interface BrowserCommands {
    menuPointer(action: 'down' | 'up'): Promise<void>
  }
}

it('gives a standard menu concentric end corners and a rounded checked item', async () => {
  mount(() => h(Menu, () => [
    h(MenuTrigger, () => 'View'),
    h(MenuContent, () => [
      h(MenuItem, () => 'First'),
      h(MenuItem, () => 'Middle'),
      h(MenuCheckboxItem, { modelValue: true }, () => 'Show grid'),
      h(MenuItem, () => 'Last'),
    ]),
  ]))

  await page.getByRole('button', { name: 'View' }).click()
  const menu = page.getByRole('menu')
  const palette = getComputedStyle(document.documentElement)
  await expect.element(menu).toHaveStyle({ borderRadius: '16px', padding: '4px', gap: '2px', borderWidth: '0px' })
  await expect.element(menu.getByRole('menuitem', { name: 'First' })).toHaveStyle({ borderRadius: '12px 12px 4px 4px', minHeight: '44px' })
  await expect.element(menu.getByRole('menuitem', { name: 'Middle' })).toHaveStyle({ borderRadius: '4px' })
  await expect.element(menu.getByRole('menuitem', { name: 'Last' })).toHaveStyle({ borderRadius: '4px 4px 12px 12px' })
  const checked = menu.getByRole('menuitemcheckbox', { name: 'Show grid', checked: true })
  await expect.element(checked).toHaveStyle({ borderRadius: '12px', backgroundColor: palette.getPropertyValue('--md-sys-color-tertiary-container').trim() })
  await expect.element(checked.locator('svg')).toHaveStyle({ width: '20px', color: palette.getPropertyValue('--md-sys-color-on-tertiary-container').trim() })
})

it('shows the menu item state layer on hover, highlight, and pointer press', async () => {
  mount(() => h(Menu, () => [
    h(MenuTrigger, () => 'File'),
    h(MenuContent, () => [
      h(MenuItem, { onPointermove: (event: PointerEvent) => event.preventDefault() }, () => 'Rename'),
      h(MenuItem, () => 'Move'),
      h(MenuItem, { disabled: true }, () => 'Archive'),
    ]),
  ]))

  await page.getByRole('button', { name: 'File' }).click()
  const rename = page.getByRole('menuitem', { name: 'Rename' })
  const item = rename.element()
  const layer = () => getComputedStyle(item, '::before')
  expect(layer().content).toBe('""')
  expect(layer().opacity).toBe('0')

  await rename.hover()
  await expect.poll(() => layer().opacity).toBe('0.08')
  await commands.menuPointer('down')
  try {
    await expect.poll(() => layer().opacity).toBe('0.1')
  } finally {
    await commands.menuPointer('up')
  }

  await page.getByRole('button', { name: 'File' }).click()
  const highlighted = page.getByRole('menuitem', { name: 'Move' }).element()
  const disabled = page.getByRole('menuitem', { name: 'Archive' }).element()
  highlighted.setAttribute('data-highlighted', '')
  disabled.setAttribute('data-highlighted', '')
  disabled.removeAttribute('aria-disabled')
  await expect.poll(() => getComputedStyle(highlighted, '::before').opacity).toBe('0.08')
  expect(getComputedStyle(disabled, '::before').opacity).toBe('0')
})

it('stacks separated group cards and applies the vibrant palette to cards and checked items', async () => {
  const vibrant = ref(false)
  mount(() => h(Menu, () => [
    h(MenuTrigger, () => 'File'),
    h(MenuContent, { layout: 'grouped', vibrant: vibrant.value }, () => [
      h(MenuGroup, () => h(MenuItem, () => 'Rename')),
      h(MenuGroup, () => h(MenuCheckboxItem, { modelValue: true }, () => 'Pin')),
      h(MenuGroup, () => h(MenuItem, () => 'Archive')),
    ]),
  ]))

  await page.getByRole('button', { name: 'File' }).click()
  const menu = page.getByRole('menu')
  const first = menu.getByRole('group').nth(0)
  const middle = menu.getByRole('group').nth(1)
  const last = menu.getByRole('group').nth(2)
  const palette = getComputedStyle(document.documentElement)
  await expect.element(menu).toHaveStyle({ backgroundColor: 'transparent', boxShadow: 'none', padding: '0px', gap: '2px' })
  await expect.element(first).toHaveStyle({
    borderRadius: '16px 16px 8px 8px',
    backgroundColor: palette.getPropertyValue('--md-sys-color-surface-container-low').trim(),
  })
  await expect.element(first).not.toHaveStyle({ boxShadow: 'none' })
  await expect.element(first.getByRole('menuitem', { name: 'Rename' })).toHaveStyle({ borderRadius: '12px' })
  await expect.element(middle).toHaveStyle({ borderRadius: '8px' })
  await expect.element(last).toHaveStyle({ borderRadius: '8px 8px 16px 16px' })

  vibrant.value = true
  await expect.element(first).toHaveStyle({ backgroundColor: palette.getPropertyValue('--md-sys-color-tertiary-container').trim() })
  const checked = middle.getByRole('menuitemcheckbox', { name: 'Pin', checked: true })
  await expect.element(checked).toHaveStyle({ borderRadius: '12px', backgroundColor: palette.getPropertyValue('--md-sys-color-tertiary').trim() })
  await expect.element(checked.locator('svg')).toHaveStyle({ color: palette.getPropertyValue('--md-sys-color-on-tertiary').trim() })
})

it('opens from its trigger and selects an item with ArrowDown and Enter', async () => {
  const select = vi.fn()
  const other = vi.fn()
  mount(() => h(Menu, () => [
    h(MenuTrigger, () => 'File'),
    h(MenuContent, () => [
      h(MenuItem, { onSelect: select }, () => 'Rename'),
      h(MenuItem, { onSelect: other }, () => 'Move'),
    ]),
  ]))

  const trigger = page.getByRole('button', { name: 'File' })
  const menu = page.getByRole('menu')
  await trigger.click()
  await userEvent.keyboard('{ArrowDown}')
  const item = menu.getByRole('menuitem', { name: 'Rename' })
  await expect.element(item).toHaveFocus()
  await expect.poll(() => getComputedStyle(item.element(), '::before').opacity).toBe('0.1')
  await userEvent.keyboard('{Enter}')
  expect(select).toHaveBeenCalledTimes(1)
  expect(other).not.toHaveBeenCalled()
  await expect.element(menu).not.toBeInTheDocument()
  await expect.element(trigger).toHaveFocus()
})

it('toggles a checkbox item and shows the checked indicator on reopen', async () => {
  const checked = ref(false)
  mount(() => h(Menu, () => [
    h(MenuTrigger, () => 'View'),
    h(MenuContent, () => h(MenuCheckboxItem, {
      modelValue: checked.value,
      'onUpdate:modelValue': (value) => { checked.value = value },
    }, () => 'Show grid')),
  ]))

  const trigger = page.getByRole('button', { name: 'View' })
  const item = page.getByRole('menuitemcheckbox', { name: 'Show grid' })
  const indicator = item.locator('[data-slot="menu-checkbox-item-indicator"] svg')
  await trigger.click()
  await expect.element(item).toHaveAttribute('aria-checked', 'false')
  await expect.element(indicator).not.toBeInTheDocument()
  await item.click()
  expect(checked.value).toBe(true)

  await trigger.click()
  await expect.element(item).toHaveAttribute('aria-checked', 'true')
  await expect.element(indicator).toBeVisible()
  await item.click()
  expect(checked.value).toBe(false)
})

it('separates radio options and moves the checked state to the selected option', async () => {
  const order = ref('name')
  mount(() => h(Menu, () => [
    h(MenuTrigger, () => 'Sort'),
    h(MenuContent, () => h(MenuRadioGroup, {
      modelValue: order.value,
      'onUpdate:modelValue': (value) => { order.value = value },
    }, () => [
      h(MenuRadioItem, { value: 'name' }, () => 'Name'),
      h(MenuRadioItem, { value: 'date' }, () => 'Date'),
    ])),
  ]))

  const trigger = page.getByRole('button', { name: 'Sort' })
  await trigger.click()
  const name = page.getByRole('menuitemradio', { name: 'Name' })
  const date = page.getByRole('menuitemradio', { name: 'Date' })
  expect(date.element().getBoundingClientRect().top - name.element().getBoundingClientRect().bottom).toBe(2)
  await date.click()
  await trigger.click()
  await expect.element(date).toHaveAttribute('aria-checked', 'true')
  await expect.element(name).toHaveAttribute('aria-checked', 'false')
})

it('opens a context menu on right-click and passes the selected action', async () => {
  const select = vi.fn()
  mount(() => h(ContextMenu, () => [
    h(ContextMenuTrigger, { class: 'block p-6' }, () => 'Document'),
    h(ContextMenuContent, () => h(ContextMenuItem, { onSelect: select }, () => 'Duplicate')),
  ]))

  const menu = page.getByRole('menu')
  await expect.element(menu).not.toBeInTheDocument()
  await page.getByText('Document').click({ button: 'right' })
  await expect.element(menu).toBeVisible()
  await menu.getByRole('menuitem', { name: 'Duplicate' }).click()
  expect(select).toHaveBeenCalledTimes(1)
  await expect.element(menu).not.toBeInTheDocument()
})
