import { expect, it, onTestFinished } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { h, nextTick, ref, Teleport } from 'vue'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '../dialog'
import type { DialogContentProps } from '../dialog'
import { LoadingIndicator } from '../loading-indicator'
import { CircularProgress } from '../progress'
import { Skeleton } from '../skeleton'
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '../sheet'
import type { SheetContentProps } from '../sheet'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../tooltip'
import { mount } from './mount'

function dialogParts(props: DialogContentProps & { onTransitionstart?: (event: TransitionEvent) => void } = {}) {
  return [
    h(DialogTrigger, { asChild: true }, () => h('button', 'Open details')),
    h(DialogContent, props, () => [
      h(DialogTitle, () => 'Details'),
      h(DialogDescription, () => 'Review the changes.'),
      h(DialogClose, { asChild: true }, () => h('button', 'Done')),
    ]),
  ]
}

it('opens and closes a named dialog with M3 motion, trapped focus, and focus return', async () => {
  const open = ref(false)
  const callerStarts: string[] = []
  mount(() => h('div', [
    h(Dialog, {
      open: open.value,
      'onUpdate:open': value => { open.value = value },
    }, () => [
      ...dialogParts({
        showClose: true,
        onTransitionstart: (event: TransitionEvent) => { callerStarts.push(event.propertyName) },
      }),
    ]),
    h('button', 'Outside'),
  ]))

  const trigger = page.getByRole('button', { name: 'Open details' })
  const dialog = page.getByRole('dialog', { name: 'Details' })
  await trigger.click()
  await expect.element(dialog).toHaveAccessibleDescription('Review the changes.')
  expect(getComputedStyle(dialog.element(), '::before').boxShadow).not.toBe('none')
  await expect.poll(() => callerStarts).toContain('transform')
  expect(open.value).toBe(true)
  expect(trigger.element().querySelector('button')).toBeNull()

  const done = dialog.getByRole('button', { name: 'Done' })
  const close = dialog.getByRole('button', { name: 'Close' })
  await expect.element(done).toHaveFocus()
  await userEvent.keyboard('{Tab}{Tab}')
  await expect.element(done).toHaveFocus()
  await close.click()
  await expect.element(dialog).not.toBeInTheDocument()
  await expect.element(trigger).toHaveFocus()

  await trigger.click()
  await done.click()
  await expect.element(dialog).not.toBeInTheDocument()
  await expect.element(trigger).toHaveFocus()
  expect(open.value).toBe(false)
})

it('grows the rounded surface before fading its contents and preserves continuity during rapid dialog changes', async () => {
  const open = ref(false)
  mount(() => h(Dialog, { open: open.value }, () => [
    h(DialogContent, { class: 'shadow-none', style: { borderRadius: '12px', zIndex: 70 } }, () => [
      h(DialogTitle, () => 'Review changes'),
    ]),
  ]))

  open.value = true
  await nextTick()
  const panel = page.getByRole('dialog', { name: 'Review changes' }).element()
  const scrim = page.elementLocator(document.body).locator('[data-slot="dialog-overlay"]').element()
  const scrimOpacity = () => Number(getComputedStyle(scrim).opacity)
  const firstFrame = getComputedStyle(panel)
  expect(firstFrame.zIndex).toBe('70')
  const paint = getComputedStyle(panel, '::before')
  expect(paint.borderRadius).toBe('12px')
  expect(paint.boxShadow).toBe('none')
  expect(Number.parseFloat(paint.blockSize)).toBeLessThan(panel.getBoundingClientRect().height / 2)
  expect(Number(paint.opacity)).toBeLessThan(0.15)
  const body = page.elementLocator(panel).locator('[data-slot="dialog-body"]').element()
  expect(getComputedStyle(body).opacity).toBe('0')
  expect(scrimOpacity()).toBeLessThan(0.15)

  await expect.poll(scrimOpacity, { interval: 16 }).toBeGreaterThan(0.15)
  const opening = scrimOpacity()
  const openingTop = panel.getBoundingClientRect().top
  expect(opening).toBeLessThan(0.7)
  open.value = false
  await nextTick()
  expect(Math.abs(scrimOpacity() - opening)).toBeLessThan(0.12)
  expect(Math.abs(panel.getBoundingClientRect().top - openingTop)).toBeLessThan(6)

  open.value = true
  await nextTick()
  expect(Math.abs(scrimOpacity() - opening)).toBeLessThan(0.12)
  expect(Math.abs(panel.getBoundingClientRect().top - openingTop)).toBeLessThan(6)
  await expect.poll(scrimOpacity).toBe(1)
  expect(getComputedStyle(scrim).backgroundColor).toContain('0.32')
  expect(panel.isConnected).toBe(true)
})

it('unmounts the dialog when its finite exit ends even when loaders are running inside it', async () => {
  const open = ref(true)
  mount(() => h(Dialog, { open: open.value }, () => [
    h(DialogContent, () => [
      h(DialogTitle, () => 'Loading details'),
      h(LoadingIndicator),
      h(CircularProgress),
      h(Skeleton, { style: { height: '16px' } }),
      h('div', { style: { height: '120vh', flexShrink: 0 } }),
      h(LoadingIndicator),
    ]),
  ]))

  const panel = page.getByRole('dialog', { name: 'Loading details' }).element()
  const scrim = page.elementLocator(document.body).locator('[data-slot="dialog-overlay"]').element()
  await expect.poll(() => Number(getComputedStyle(scrim).opacity)).toBe(1)
  const runningLoops = () => panel.getAnimations({ subtree: true })
    .filter(animation => animation.effect?.getTiming().iterations === Infinity)
  await expect.poll(() => runningLoops().filter(animation => animation.playState === 'paused').length).toBe(2)
  expect(runningLoops().length).toBeGreaterThanOrEqual(6)

  open.value = false
  await nextTick()
  const exit = [...panel.getAnimations({ subtree: true }), ...scrim.getAnimations()]
    .filter(animation => animation.effect?.getComputedTiming().endTime !== Infinity)
  expect(exit.length).toBeGreaterThan(0)
  expect(runningLoops()).toHaveLength(0)
  expect(panel.getAnimations({ subtree: true }).every(animation => animation.playState !== 'paused')).toBe(true)
  await Promise.allSettled(exit.map(animation => animation.finished))
  await expect.poll(() => panel.isConnected).toBe(false)
  await expect.poll(() => scrim.isConnected).toBe(false)
})

it.each([
  { closeOnEscape: false, closeOnOutsideClick: true },
  { closeOnEscape: true, closeOnOutsideClick: false },
])('keeps Escape and outside-click dismissal independent (%o)', async (props) => {
  mount(() => h(Dialog, { defaultOpen: true }, () => dialogParts(props)))

  const dialog = page.getByRole('dialog', { name: 'Details' })
  const overlay = page.elementLocator(document.body).locator('[data-slot="dialog-overlay"]')
  await expect.element(dialog).toBeVisible()

  if (props.closeOnEscape) {
    await overlay.click({ position: { x: 8, y: 8 } })
    await expect.element(dialog).toBeVisible()
    await userEvent.keyboard('{Escape}')
  } else {
    await userEvent.keyboard('{Escape}')
    await expect.element(dialog).toBeVisible()
    await overlay.click({ position: { x: 8, y: 8 } })
  }

  await expect.element(dialog).not.toBeInTheDocument()
})

it('preserves actual presses on externally rendered editor controls and a normal outside press closes the dialog', async () => {
  const actions = ref(0)
  const editorOpen = ref(false)
  const outsideSelectors = ['.editor-popup']
  const outside = document.createElement('div')
  document.body.append(outside)
  onTestFinished(() => outside.remove())
  mount(() => h('div', [
    h(Teleport, { to: outside }, editorOpen.value ? [
      h('div', { class: 'editor-popup', style: { position: 'fixed', zIndex: '100', inset: '24px auto auto 24px' } },
        h('button', { onClick: () => actions.value++ }, 'Editor action')),
    ] : []),
    h(Dialog, () => [
      h(DialogTrigger, () => 'Open details'),
      h(DialogContent, { preserveOutsideInteraction: outsideSelectors }, () => [
        h(DialogTitle, () => 'Details'),
        h('button', { onClick: () => { editorOpen.value = true } }, 'Open editor controls'),
      ]),
    ]),
  ]))

  await page.getByRole('button', { name: 'Open details' }).click()
  const dialog = page.getByRole('dialog', { name: 'Details' })
  await expect.element(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Open editor controls' }).click()
  await page.getByRole('button', { name: 'Editor action' }).click()
  await expect.element(dialog).toBeVisible()
  expect(actions.value).toBe(1)

  await page.elementLocator(document.body).locator('[data-slot="dialog-overlay"]').click({ position: { x: 8, y: 8 } })
  await expect.element(dialog).not.toBeInTheDocument()
})

it('renders fullscreen in its designated container and can leave focus management to the caller', async () => {
  const target = document.createElement('div')
  document.body.append(target)
  onTestFinished(() => target.remove())
  mount(() => h(Dialog, () => dialogParts({
    variant: 'fullscreen',
    teleport: target,
    autoFocusOnOpen: false,
    restoreFocusOnClose: false,
  })))

  const trigger = page.getByRole('button', { name: 'Open details' })
  const dialog = page.getByRole('dialog', { name: 'Details' })
  await trigger.click()
  await expect.element(dialog).toHaveStyle({ borderRadius: '0px' })
  expect(target.contains(dialog.element())).toBe(true)
  expect(dialog.element().getBoundingClientRect().toJSON()).toMatchObject({
    top: 0,
    left: 0,
    width: window.innerWidth,
    height: window.innerHeight,
  })

  const done = dialog.getByRole('button', { name: 'Done' })
  await expect.element(done).not.toHaveFocus()
  await done.click()
  await expect.element(dialog).not.toBeInTheDocument()
  await expect.element(trigger).not.toHaveFocus()
})

const sides = [
  { side: 'right', corners: '16px 0px 0px 16px' },
  { side: 'left', corners: '0px 16px 16px 0px' },
  { side: 'bottom', corners: '28px 28px 0px 0px' },
] satisfies { side: NonNullable<SheetContentProps['side']>; corners: string }[]

it.each(sides)('slides the $side sheet in at its viewport edge and restores focus on Escape', async ({ side, corners }) => {
  const open = ref(false)
  mount(() => h(Sheet, { open: open.value, 'onUpdate:open': value => { open.value = value } }, () => [
    h(SheetTrigger, { asChild: true }, () => h('button', 'Open filters')),
    h(SheetContent, { side }, () => [
      h(SheetTitle, () => 'Filters'),
      h(SheetDescription, () => 'Narrow the results.'),
    ]),
  ]))

  const trigger = page.getByRole('button', { name: 'Open filters' })
  const sheet = page.getByRole('dialog', { name: 'Filters' })
  const handle = sheet.locator('[data-slot="sheet-handle"]')
  const close = sheet.getByRole('button', { name: 'Close' })
  const triggerElement = trigger.element()
  if (!(triggerElement instanceof HTMLElement)) throw new Error('Expected a sheet trigger')
  triggerElement.focus()
  triggerElement.click()
  await nextTick()
  const panel = sheet.element()
  const firstFrame = panel.getBoundingClientRect()
  const scrim = page.elementLocator(document.body).locator('[data-slot="sheet-overlay"]').element()
  const scrimOpacity = () => Number(getComputedStyle(scrim).opacity)
  expect(scrimOpacity()).toBeLessThan(0.15)
  if (side === 'bottom') expect(firstFrame.top).toBeGreaterThanOrEqual(window.innerHeight - 2)
  else if (side === 'left') expect(firstFrame.right).toBeLessThanOrEqual(2)
  else expect(firstFrame.left).toBeGreaterThanOrEqual(window.innerWidth - 2)

  await expect.poll(scrimOpacity, { interval: 16 }).toBeGreaterThan(0.15)
  const opening = scrimOpacity()
  const movingEdge = panel.getBoundingClientRect()[side]
  open.value = false
  await nextTick()
  expect(Math.abs(scrimOpacity() - opening)).toBeLessThan(0.12)
  expect(Math.abs(panel.getBoundingClientRect()[side] - movingEdge)).toBeLessThan(12)
  expect(panel.getAnimations({ subtree: true }).every(animation => animation.playState !== 'paused')).toBe(true)
  open.value = true
  await nextTick()
  expect(Math.abs(scrimOpacity() - opening)).toBeLessThan(0.12)
  expect(Math.abs(panel.getBoundingClientRect()[side] - movingEdge)).toBeLessThan(12)

  await expect.element(sheet).toHaveAccessibleDescription('Narrow the results.')
  await expect.element(sheet).toHaveStyle({ borderRadius: corners })
  await expect.poll(() => sheet.element().getBoundingClientRect()[side])
    .toBe(side === 'left' ? 0 : side === 'right' ? window.innerWidth : window.innerHeight)
  await expect.poll(scrimOpacity).toBe(1)

  if (side === 'bottom') {
    await expect.element(handle).toBeVisible()
    await expect.element(close).not.toBeInTheDocument()
  } else {
    await expect.element(handle).not.toBeInTheDocument()
    await expect.element(close).toBeVisible()
  }

  await userEvent.keyboard('{Escape}')
  await expect.poll(() => panel.isConnected || scrim.isConnected).toBe(false)
  await expect.element(trigger).toHaveFocus()
})

it('runs the caller close control on a sheet with an independent outside selector', async () => {
  mount(() => h('div', [
    h('button', {
      class: 'date-portal',
      style: { position: 'fixed', zIndex: '100', inset: '24px auto auto 24px' },
    }, 'Calendar shortcut'),
    h(Sheet, () => [
      h(SheetTrigger, () => 'Open filters'),
      h(SheetContent, { side: 'bottom', preserveOutsideInteraction: ['.date-portal'] }, () => [
        h(SheetTitle, () => 'Filters'),
        h(SheetClose, { asChild: true }, () => h('button', 'Apply')),
      ]),
    ]),
  ]))

  const trigger = page.getByRole('button', { name: 'Open filters' })
  await trigger.click()
  const sheet = page.getByRole('dialog', { name: 'Filters' })
  await page.getByRole('button', { name: 'Calendar shortcut' }).click()
  await expect.element(sheet).toBeVisible()
  await sheet.getByRole('button', { name: 'Apply' }).click()
  await expect.element(sheet).not.toBeInTheDocument()
  await expect.element(trigger).toHaveFocus()
})

it('exposes a rich tooltip on an asChild trigger, then hides it on Escape without moving focus', async () => {
  mount(() => h(TooltipProvider, { delayDuration: 0, content: { variant: 'rich', side: 'bottom' } }, () => [
    h(Tooltip, () => [
      h(TooltipTrigger, { asChild: true }, () => h('button', 'Discard draft')),
      h(TooltipContent, {}, {
        title: () => 'Discard',
        default: () => 'Removes the unsaved draft.',
      }),
    ]),
  ]))

  await userEvent.keyboard('{Tab}')
  const trigger = page.getByRole('button', { name: 'Discard draft' })
  const tooltip = page.getByRole('tooltip')
  await expect.element(trigger).toHaveFocus()
  await expect.element(tooltip).toHaveTextContent('Removes the unsaved draft.')
  await expect.element(tooltip).toHaveAttribute('data-side', 'bottom')
  await expect.element(trigger).toHaveAccessibleDescription('Discard Removes the unsaved draft.')
  await userEvent.keyboard('{Escape}')
  await expect.element(tooltip).not.toBeInTheDocument()
  await expect.element(trigger).toHaveFocus()
})

it('honors the provider delay for a second tooltip when its skip interval is zero', async () => {
  mount(() => h(TooltipProvider, {
    delayDuration: 300,
    skipDelayDuration: 0,
    disableHoverableContent: true,
  }, () => [
    h(Tooltip, () => [
      h(TooltipTrigger, () => 'First action'),
      h(TooltipContent, () => 'First help'),
    ]),
    h(Tooltip, () => [
      h(TooltipTrigger, () => 'Second action'),
      h(TooltipContent, () => 'Second help'),
    ]),
  ]))

  const first = page.getByRole('button', { name: 'First action' })
  const second = page.getByRole('button', { name: 'Second action' })
  const tooltip = page.getByRole('tooltip')
  await first.hover()
  await expect.element(tooltip).toHaveTextContent('First help')
  await expect.element(first).toHaveAttribute('data-state', 'delayed-open')

  await second.hover()
  expect(tooltip.query()?.textContent ?? '').not.toContain('Second help')
  await expect.element(tooltip).toHaveTextContent('Second help')
  await expect.element(second).toHaveAttribute('data-state', 'delayed-open')
})

it('opens for programmatic focus unless the tooltip opts into keyboard focus', async () => {
  mount(() => h('div', [
    h('button', 'Outside'),
    h(Tooltip, { ignoreNonKeyboardFocus: true }, () => [
      h(TooltipTrigger, () => 'Keyboard help'),
      h(TooltipContent, () => 'Requires keyboard focus'),
    ]),
    h(Tooltip, () => [
      h(TooltipTrigger, () => 'Focus help'),
      h(TooltipContent, () => 'Appears for programmatic focus'),
    ]),
  ]))

  await page.getByRole('button', { name: 'Outside' }).click()
  const keyboardHelp = page.getByRole('button', { name: 'Keyboard help' }).element()
  const focusHelp = page.getByRole('button', { name: 'Focus help' }).element()
  if (!(keyboardHelp instanceof HTMLElement) || !(focusHelp instanceof HTMLElement)) throw new Error('Expected buttons')
  keyboardHelp.focus()
  const tooltip = page.getByRole('tooltip')
  await expect.element(tooltip).not.toBeInTheDocument()
  focusHelp.focus()
  await expect.element(tooltip).toHaveTextContent('Appears for programmatic focus')
})
