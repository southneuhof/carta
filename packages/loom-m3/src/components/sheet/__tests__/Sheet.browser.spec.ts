import { expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { h } from 'vue'
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@southneuhof/loom-m3'
import type { SheetContentProps } from '@southneuhof/loom-m3'
import { mount } from '../../__tests__/mount'

const sides = [
  { side: 'right', corners: '16px 0px 0px 16px' },
  { side: 'left', corners: '0px 16px 16px 0px' },
  { side: 'bottom', corners: '28px 28px 0px 0px' },
] satisfies { side: NonNullable<SheetContentProps['side']>; corners: string }[]

it.each(sides)('places the $side sheet at its viewport edge and dismisses it with Escape', async ({ side, corners }) => {
  mount(() => h(Sheet, () => [
    h(SheetTrigger, () => 'Open filters'),
    h(SheetContent, { side }, () => [
      h(SheetTitle, () => 'Filters'),
      h(SheetDescription, () => 'Narrow the results.'),
    ]),
  ]))

  const trigger = page.getByRole('button', { name: 'Open filters' })
  const sheet = page.getByRole('dialog', { name: 'Filters' })
  const handle = sheet.locator('[data-slot="sheet-handle"]')
  const close = sheet.getByRole('button', { name: 'Close' })
  await trigger.click()
  await expect.element(sheet).toHaveStyle({ borderRadius: corners })
  const bounds = sheet.element().getBoundingClientRect()
  expect(bounds[side]).toBe(side === 'left' ? 0 : side === 'right' ? window.innerWidth : window.innerHeight)

  if (side === 'bottom') {
    expect(bounds.width).toBe(Math.min(window.innerWidth, 640))
    expect(bounds.left).toBe((window.innerWidth - bounds.width) / 2)
    await expect.element(handle).toBeVisible()
    await expect.element(close).not.toBeInTheDocument()
  } else {
    expect(bounds.top).toBe(0)
    expect(bounds.bottom).toBe(window.innerHeight)
    expect(bounds.width).toBe(Math.min(window.innerWidth - 48, 400))
    await expect.element(handle).not.toBeInTheDocument()
    await expect.element(close).toBeVisible()
  }

  await userEvent.keyboard('{Escape}')
  await expect.element(sheet).not.toBeInTheDocument()
  await expect.element(trigger).toHaveFocus()
})
