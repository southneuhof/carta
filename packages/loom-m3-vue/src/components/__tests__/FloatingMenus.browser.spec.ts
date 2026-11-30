import { expect, it, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { h, nextTick, ref } from 'vue'
import { Combobox, ComboboxAnchor, ComboboxContent, ComboboxInput, ComboboxItem } from '../combobox'
import {
  ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSub, ContextMenuSubContent,
  ContextMenuSubTrigger, ContextMenuTrigger,
} from '../context-menu'
import {
  Menu, MenuCheckboxItem, MenuContent, MenuGroup, MenuItem, MenuLabel, MenuRadioGroup,
  MenuRadioItem, MenuSub, MenuSubContent, MenuSubTrigger, MenuTrigger,
} from '../menu'
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from '../popover'
import { LoadingIndicator } from '../loading-indicator'
import { Select, SelectContent, SelectItem, SelectTrigger } from '../select'
import { SplitButton, SplitButtonMenuItem } from '../split-button'
import { Tooltip, TooltipContent, TooltipTrigger } from '../tooltip'
import { mount } from './mount'

it('flips a menu above its trigger, matches its changing width, and orders the menu items during motion', async () => {
  const width = ref(317)
  const transitions: string[] = []
  let opened = false
  const onTransitionstart = (event: TransitionEvent) => {
    const element = event.currentTarget
    if (element instanceof HTMLElement && event.target === element && event.propertyName === 'opacity') {
      transitions.push(element.dataset.state ?? '')
    }
  }
  const onTransitionend = (event: TransitionEvent) => {
    if (event.target === event.currentTarget && event.propertyName === 'opacity') opened = true
  }
  mount(() => h(Menu, () => [
    h(MenuTrigger, { asChild: true }, () => h('button', {
      style: { position: 'fixed', bottom: '1px', left: '20px', width: `${width.value}px` },
    }, 'File actions')),
    h(MenuContent, { side: 'bottom', matchWidth: true, onTransitionstart, onTransitionend }, () => [
      h(MenuItem, () => 'Rename'),
      h(MenuItem, { disabled: true }, () => 'Delete'),
      h(MenuItem, () => 'Duplicate'),
    ]),
  ]))

  const trigger = page.getByRole('button', { name: 'File actions', includeHidden: true })
  const menu = page.getByRole('menu')
  await userEvent.tab()
  await expect.element(trigger).toHaveFocus()
  await userEvent.keyboard('{ArrowDown}')
  const first = menu.getByRole('menuitem', { name: 'Rename' })
  const last = menu.getByRole('menuitem', { name: 'Duplicate' })
  await expect.element(first).toHaveFocus()
  await expect.element(menu).toHaveAttribute('data-side', 'top')
  await expect.element(menu).toHaveStyle({ width: '317px' })
  expect(getComputedStyle(menu.element()).getPropertyValue('--m3-trigger-width')).toBe('317px')
  await expect.poll(() => opened).toBe(true)
  expect(transitions).toContain('open')
  const firstElement = first.element()
  const lastElement = last.element()
  const positions = () => [firstElement, lastElement].map(element =>
    element instanceof HTMLElement ? element.style.getPropertyValue('--m3-menu-item-position') : '',
  )
  expect(positions()).toEqual([String(2 / 3), '0'])

  width.value = 201
  await expect.element(menu).toHaveStyle({ width: '201px' })
  expect(getComputedStyle(menu.element()).getPropertyValue('--m3-trigger-width')).toBe('201px')
  await userEvent.keyboard('{ArrowDown}')
  await expect.element(last).toHaveFocus()
  await userEvent.keyboard('{Escape}')
  await expect.element(trigger).toHaveFocus()
  await expect.poll(() => transitions).toContain('closed')
  expect(positions()).toEqual(['0', String(2 / 3)])
  await expect.element(menu).not.toBeInTheDocument()
})

it('keeps the caller element as the accessible popup when MenuContent uses asChild', async () => {
  mount(() => h(Menu, () => [
    h(MenuTrigger, () => 'Open archive actions'),
    h(MenuContent, { asChild: true, class: 'w-56' }, () =>
      h('section', { 'aria-labelledby': 'archive-actions-label' }, [
        h('span', { id: 'archive-actions-label' }, 'Archive actions'),
        h(MenuItem, () => 'Move this file'),
      ]),
    ),
  ]))

  const trigger = page.getByRole('button', { name: 'Open archive actions', includeHidden: true })
  await trigger.click()
  const menu = page.getByRole('menu')
  await expect.element(menu).toBeVisible()
  const host = menu.element()
  expect(host.tagName).toBe('SECTION')
  await expect.element(menu).toHaveAccessibleName('Archive actions')
  expect(host.matches(':popover-open')).toBe(true)
  const paint = getComputedStyle(host)
  expect(paint.overflow).toBe('visible')
  expect(paint.clipPath).toBe('none')
  expect(paint.boxShadow).not.toBe('none')
  expect(host.getBoundingClientRect().width).toBe(224)
  await userEvent.keyboard('{Escape}')
  await expect.element(menu).not.toBeInTheDocument()
  await expect.element(trigger).toHaveFocus()
})

it('keeps a menu open over editor controls and supports disabling initial focus', async () => {
  const editor = vi.fn()
  mount(() => h('section', [
    h(Menu, () => [
      h(MenuTrigger, () => 'Tools'),
      h(MenuContent, { preserveOutsideInteraction: true, autoFocusOnOpen: false }, () =>
        h(MenuItem, () => 'Insert template')),
    ]),
    h('button', { class: 'tox', onClick: editor }, 'Text editor toolbar'),
    h('button', 'Ordinary outside control'),
  ]))

  const trigger = page.getByRole('button', { name: 'Tools' })
  const menu = page.getByRole('menu')
  await trigger.click()
  await expect.element(menu).toBeVisible()
  await expect.element(trigger).toHaveFocus()
  await page.getByRole('button', { name: 'Text editor toolbar' }).click()
  expect(editor).toHaveBeenCalledTimes(1)
  await expect.element(menu).toBeVisible()
  await page.getByRole('button', { name: 'Ordinary outside control' }).click()
  await expect.element(menu).not.toBeInTheDocument()
})

it('selects menu checkbox and radio items and keeps a canceled action open', async () => {
  const checked = ref<boolean | 'indeterminate'>('indeterminate')
  const sort = ref<string | number>(1)
  mount(() => h(Menu, () => [
    h(MenuTrigger, () => 'View options'),
    h(MenuContent, { layout: 'grouped', vibrant: true }, () => [
      h(MenuGroup, () => [
        h(MenuLabel, () => 'Display'),
        h(MenuCheckboxItem, {
          modelValue: checked.value,
          'onUpdate:modelValue': value => { checked.value = value },
          onSelect: event => event.preventDefault(),
        }, () => 'Show grid'),
      ]),
      h(MenuRadioGroup, {
        modelValue: sort.value,
        'onUpdate:modelValue': value => {
          if (typeof value === 'string' || typeof value === 'number') sort.value = value
        },
      }, () => [
        h(MenuRadioItem, { value: 1 }, () => 'First version'),
        h(MenuRadioItem, { value: '1' }, () => 'Second version'),
      ]),
    ]),
  ]))

  const trigger = page.getByRole('button', { name: 'View options', includeHidden: true })
  await trigger.click()
  const menu = page.getByRole('menu')
  const group = menu.getByRole('group', { name: 'Display' })
  await expect.element(group).toHaveStyle({ borderTopLeftRadius: '16px' })
  const grid = group.getByRole('menuitemcheckbox', { name: 'Show grid' })
  await expect.element(grid).toHaveAttribute('aria-checked', 'mixed')
  await grid.click()
  await expect.element(grid).toHaveAttribute('aria-checked', 'true')
  const sortFirst = menu.getByRole('menuitemradio', { name: 'First version' })
  const sortSecond = menu.getByRole('menuitemradio', { name: 'Second version' })
  await expect.element(sortFirst).toHaveAttribute('aria-checked', 'true')
  await sortSecond.click()
  await expect.element(menu).not.toBeInTheDocument()
  await trigger.click()
  await expect.element(sortSecond).toHaveAttribute('aria-checked', 'true')
  await expect.element(sortFirst).toHaveAttribute('aria-checked', 'false')
})

it('opens a submenu with ArrowRight and returns focus one menu at a time on Escape', async () => {
  mount(() => h(Menu, () => [
    h(MenuTrigger, () => 'Edit'),
    h(MenuContent, () =>
      h(MenuSub, () => [
        h(MenuSubTrigger, () => 'Move to'),
        h(MenuSubContent, () => h(MenuItem, () => 'Archive')),
      ]),
    ),
  ]))

  const trigger = page.getByRole('button', { name: 'Edit', includeHidden: true })
  const destination = page.getByRole('menuitem', { name: 'Move to' })
  await userEvent.tab()
  await userEvent.keyboard('{ArrowDown}')
  await expect.element(destination).toHaveFocus()
  await userEvent.keyboard('{ArrowRight}')
  const nested = page.elementLocator(document.body).locator('[data-slot="menu-sub-content"]')
  await expect.element(nested).toHaveClass('m3-menu-motion')
  await expect.element(nested.getByRole('menuitem', { name: 'Archive' })).toHaveFocus()
  await userEvent.keyboard('{Escape}')
  await expect.element(destination).toHaveFocus()
  await expect.element(nested).not.toBeInTheDocument()
  await userEvent.keyboard('{Escape}')
  await expect.element(trigger).toHaveFocus()
})

it('opens a context menu from a custom right-click target and selects an action in its submenu', async () => {
  const select = vi.fn()
  mount(() => h(ContextMenu, () => [
    h(ContextMenuTrigger, { asChild: true }, () => h('button', 'Document')),
    h(ContextMenuContent, () => [
      h(ContextMenuItem, () => 'Copy link'),
      h(ContextMenuSub, () => [
        h(ContextMenuSubTrigger, () => 'Share with'),
        h(ContextMenuSubContent, () =>
          h(ContextMenuItem, { onSelect: select }, () => 'Project team'),
        ),
      ]),
    ]),
  ]))

  const menu = page.elementLocator(document.body).locator('[data-slot="context-menu-content"]')
  await page.getByRole('button', { name: 'Document' }).click({ button: 'right' })
  await expect.element(menu).toBeVisible()
  await expect.element(menu).toHaveClass('m3-menu-motion')
  await userEvent.keyboard('{End}')
  await expect.element(menu.getByRole('menuitem', { name: 'Share with' })).toHaveFocus()
  await userEvent.keyboard('{ArrowRight}')
  const content = menu.locator('[data-slot="context-menu-sub-content"]')
  await expect.element(content).toHaveClass('m3-menu-motion')
  await expect.element(content.getByRole('menuitem', { name: 'Project team' })).toHaveFocus()
  await userEvent.keyboard('{Enter}')
  expect(select).toHaveBeenCalledTimes(1)
  await expect.element(menu).not.toBeInTheDocument()
})

it('runs the split primary action separately and restores the secondary trigger after Escape', async () => {
  const save = vi.fn()
  const copy = vi.fn()
  const open = ref(false)
  mount(() => h(SplitButton, {
    open: open.value,
    'onUpdate:open': value => { open.value = value },
    onClick: save,
  }, {
    default: () => 'Save',
    menu: () => h(SplitButtonMenuItem, { onSelect: copy }, () => 'Save a copy'),
  }))

  await page.getByRole('button', { name: 'Save', exact: true }).click()
  expect(save).toHaveBeenCalledTimes(1)
  const trigger = page.getByRole('button', { name: 'More options', includeHidden: true })
  await expect.element(trigger).toHaveAttribute('aria-expanded', 'false')
  await expect.element(trigger).toHaveStyle({ borderRadius: '4px 20px 20px 4px' })
  await trigger.click()
  await expect.element(trigger).toHaveAttribute('aria-expanded', 'true')
  await expect.element(trigger).toHaveStyle({ borderRadius: '20px' })
  await page.getByRole('menuitem', { name: 'Save a copy' }).click()
  expect(copy).toHaveBeenCalledTimes(1)
  expect(open.value).toBe(false)

  await trigger.click()
  await userEvent.keyboard('{Escape}')
  await expect.element(trigger).toHaveAttribute('aria-expanded', 'false')
  await expect.element(trigger).toHaveFocus()
  expect(save).toHaveBeenCalledTimes(1)
})

it('matches a custom popover anchor and keeps the popover open during allowed outside interaction', async () => {
  const editor = vi.fn()
  const open = ref(false)
  mount(() => h('main', [
    h(Popover, {
      open: open.value,
      'onUpdate:open': value => { open.value = value },
    }, ({ close }: { close: () => void }) => [
      h(PopoverAnchor, { asChild: true }, () => h('div', { style: { width: '240px' } }, [
        h(PopoverTrigger, { asChild: true }, () => h('button', 'Choose location')),
      ])),
      h(PopoverContent, {
        'aria-label': 'Location options',
        matchWidth: true,
        autoFocusOnOpen: false,
        preserveOutsideInteraction: ['.location-editor'],
        teleport: false,
      }, () => h('button', { onClick: close }, 'Done')),
    ]),
    h('button', {
      class: 'location-editor',
      style: { position: 'fixed', top: '8px', right: '8px' },
      onClick: editor,
    }, 'Edit location'),
  ]))

  const trigger = page.getByRole('button', { name: 'Choose location' })
  const panel = page.getByRole('dialog', { name: 'Location options' })
  await trigger.click()
  await expect.element(panel).toHaveStyle({ width: '240px' })
  expect(getComputedStyle(panel.element()).getPropertyValue('--m3-trigger-width')).toBe('240px')
  expect(panel.element().closest('main')).not.toBeNull()
  await expect.element(trigger).toHaveFocus()
  await page.getByRole('button', { name: 'Edit location' }).click()
  expect(editor).toHaveBeenCalledTimes(1)
  await expect.element(panel).toBeVisible()
  await panel.getByRole('button', { name: 'Done' }).click()
  await expect.element(panel).not.toBeInTheDocument()
  expect(open.value).toBe(false)
})

it('opens a touch context menu after its configured hold and ignores a released press', async () => {
  mount(() => h(ContextMenu, { pressOpenDelay: 80 }, () => [
    h(ContextMenuTrigger, { asChild: true }, () => h('button', 'Touch target')),
    h(ContextMenuContent, () => h(ContextMenuItem, () => 'Copy')),
  ]))

  const trigger = page.getByRole('button', { name: 'Touch target' }).element()
  const menu = page.getByRole('menu')
  const event = (type: string) => new PointerEvent(type, {
    pointerType: 'touch', isPrimary: true, pointerId: 1, button: 0,
    clientX: 20, clientY: 25, bubbles: true, cancelable: true,
  })
  trigger.dispatchEvent(event('pointerdown'))
  trigger.dispatchEvent(event('pointerup'))
  await expect.poll(() => new Promise(resolve => setTimeout(() => resolve(menu.query() !== null), 100))).toBe(false)

  trigger.dispatchEvent(event('pointerdown'))
  await expect.element(menu, { timeout: 400 }).toBeVisible()
  trigger.dispatchEvent(event('pointerup'))
  await userEvent.keyboard('{Escape}')
  await expect.element(menu).not.toBeInTheDocument()
})

it.each([
  {
    slot: 'menu-content',
    popup: (open: boolean) => h(Menu, { open }, () => [
      h(MenuTrigger, () => 'Actions'),
      h(MenuContent, () => h(MenuItem, () => 'Archive')),
    ]),
  },
  {
    slot: 'select-content',
    popup: (open: boolean) => h(Select, { open }, () => [
      h(SelectTrigger, { label: 'Page size' }),
      h(SelectContent, { class: 'max-h-80' }, () =>
        Array.from({ length: 20 }, (_, index) => h(SelectItem, { value: String(index + 1) }, () => String(index + 1))),
      ),
    ]),
  },
  {
    slot: 'combobox-content',
    popup: (open: boolean) => h(Combobox, { open }, () => [
      h(ComboboxAnchor, () => h(ComboboxInput, { 'aria-label': 'City' })),
      h(ComboboxContent, () => h(ComboboxItem, { value: 'rome' }, () => 'Rome')),
    ]),
  },
  {
    slot: 'popover-content',
    popup: (open: boolean) => h(Popover, { open }, () => [
      h(PopoverTrigger, () => 'Details'),
      h(PopoverContent, { class: 'w-[320px] max-h-20 overflow-y-auto p-1' }, () => [
        h('p', { class: 'h-32' }, 'Details about this record.'),
        h(LoadingIndicator, { label: 'Loading details' }),
      ]),
    ]),
  },
  {
    slot: 'tooltip-content',
    popup: (open: boolean) => h(Tooltip, { open }, () => [
      h(TooltipTrigger, () => 'Help'),
      h(TooltipContent, { variant: 'rich' }, () => 'Details about this action.'),
    ]),
  },
])('keeps $slot elevated and releases the top layer after exit', async ({ slot, popup }) => {
  const open = ref(false)
  mount(() => popup(open.value))
  open.value = true
  const locator = page.elementLocator(document.body).locator(`[data-slot="${slot}"]:popover-open`)
  await expect.element(locator).toBeInTheDocument()
  const host = locator.element()
  const css = getComputedStyle(host)
  expect(css.overflow).toBe('visible')
  expect(css.clipPath).toBe('none')
  expect(css.filter).toBe('none')
  expect(css.backgroundColor).toBe('rgba(0, 0, 0, 0)')
  expect(getComputedStyle(host, '::before').boxShadow).not.toBe('none')

  if (slot === 'select-content' || slot === 'popover-content') {
    const viewport = Array.from(host.querySelectorAll('*')).find(element =>
      getComputedStyle(element).overflowY === 'auto' && element.scrollHeight > element.clientHeight,
    )
    expect(viewport?.clientHeight).toBe(slot === 'select-content' ? 320 : 80)
    if (!viewport) throw new Error('Expected a scrollable popup')
    viewport.scrollTop = viewport.scrollHeight
    expect(viewport.scrollTop).toBeGreaterThan(0)
    if (slot === 'popover-content') {
      expect(host.getBoundingClientRect().width).toBe(320)
      expect(getComputedStyle(viewport).padding).toBe('4px')
    }
  }

  await expect.poll(() => host.hasAttribute('data-starting-style')).toBe(false)
  await expect.poll(() => host.getAnimations({ subtree: true }).some(animation => animation instanceof CSSTransition)).toBe(false)
  if (slot === 'popover-content') {
    expect(host.getAnimations({ subtree: true }).some(animation => animation.effect?.getComputedTiming().endTime === Infinity)).toBe(true)
  }
  open.value = false
  await nextTick()
  const exits = host.getAnimations({ subtree: true })
  expect(exits.length).toBeGreaterThan(0)
  expect(exits.some(animation => animation.playState === 'paused')).toBe(false)
  expect(Math.max(...exits.map(animation => Number(animation.effect?.getComputedTiming().endTime)))).toBe(100)
  const clipPaths = [host, ...host.querySelectorAll('*')].map(element => getComputedStyle(element).clipPath)
  expect(clipPaths.some(clip => /inset\([^)]*-\d/.test(clip))).toBe(false)
  await Promise.allSettled(exits.map(animation => animation.finished))
  await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
  expect(host.matches(':popover-open')).toBe(false)

  if (slot === 'select-content' || slot === 'tooltip-content') {
    open.value = true
    await expect.element(locator).toBeInTheDocument()
    const reopened = locator.element()
    const reveal = reopened.querySelector('[data-menu-reveal]')
    if (!reveal) throw new Error('Expected the revealed popup surface')
    const fade = () => reopened.getAnimations().find(animation =>
      animation instanceof CSSTransition && animation.transitionProperty === 'opacity')
    await expect.poll(() => Boolean(fade()), { interval: 10 }).toBe(true)
    const entering = fade()
    const [clipping] = reveal.getAnimations()
    if (!entering || !clipping) throw new Error('Expected a popup mid-enter')
    entering.currentTime = 20
    clipping.currentTime = 20
    const partialOpacity = Number(getComputedStyle(reopened).opacity)
    expect(partialOpacity).toBeGreaterThan(0)
    expect(partialOpacity).toBeLessThan(0.5)
    open.value = false
    await nextTick()
    expect(Number(getComputedStyle(reopened).opacity)).toBeLessThanOrEqual(partialOpacity + 0.01)
    expect(getComputedStyle(reveal).clipPath).not.toMatch(/^inset\(0px round/)
    await expect.element(locator).not.toBeInTheDocument()
  }
})
