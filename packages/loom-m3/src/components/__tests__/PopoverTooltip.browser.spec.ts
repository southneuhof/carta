import { expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { h } from 'vue'
import {
  Popover, PopoverClose, PopoverContent, PopoverTrigger, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger,
} from '@southneuhof/loom-m3'
import { mount } from './mount'

it('matches the popover to the trigger width and closes from inside the surface', async () => {
  mount(() => h(Popover, () => [
    h(PopoverTrigger, { class: 'w-64' }, () => 'Options'),
    h(PopoverContent, { matchWidth: true }, () => [
      h('p', 'Display options'),
      h(PopoverClose, () => 'Done'),
    ]),
  ]))

  const trigger = page.getByRole('button', { name: 'Options' })
  const popover = page.getByRole('dialog')
  await trigger.click()
  await expect.element(popover).toHaveStyle({
    borderRadius: '16px',
    backgroundColor: getComputedStyle(document.documentElement).getPropertyValue('--md-sys-color-surface-container-low').trim(),
  })
  expect(popover.element().getBoundingClientRect().width).toBe(trigger.element().getBoundingClientRect().width)
  await popover.getByRole('button', { name: 'Done' }).click()
  await expect.element(popover).not.toBeInTheDocument()
  await expect.element(trigger).toHaveFocus()
})

it('shows a plain tooltip on hover and a rich tooltip on keyboard focus', async () => {
  mount(() => h(TooltipProvider, { delayDuration: 0 }, () => h('div', { class: 'flex gap-6 p-12' }, [
    h(Tooltip, () => [
      h(TooltipTrigger, () => 'Refresh'),
      h(TooltipContent, () => 'Reload the data'),
    ]),
    h(Tooltip, () => [
      h(TooltipTrigger, () => 'Sync'),
      h(TooltipContent, { variant: 'rich' }, {
        title: () => 'Cloud sync',
        default: () => 'Changes sync every five minutes.',
        actions: () => h('button', 'Learn more'),
      }),
    ]),
  ])))

  const plain = page.elementLocator(document.body).locator('[data-slot="tooltip-content"][data-variant="plain"]')
  const rich = page.elementLocator(document.body).locator('[data-slot="tooltip-content"][data-variant="rich"]')
  const refresh = page.getByRole('button', { name: 'Refresh' })
  const sync = page.getByRole('button', { name: 'Sync' })

  await refresh.hover()
  await expect.element(plain).toHaveStyle({ borderRadius: '4px' })
  await expect.element(refresh).toHaveAccessibleDescription('Reload the data')
  await userEvent.keyboard('{Escape}')
  await expect.element(plain).not.toBeInTheDocument()

  await userEvent.tab()
  await userEvent.tab()
  await expect.element(sync).toHaveFocus()
  await expect.element(rich).toHaveStyle({ borderRadius: '12px' })
  await expect.element(rich.getByText('Cloud sync', { exact: true })).toBeVisible()
  await expect.element(rich.getByText('Changes sync every five minutes.', { exact: true })).toBeVisible()
  await expect.element(rich.getByRole('button', { name: 'Learn more' })).toBeVisible()
})
