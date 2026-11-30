import { Fab } from '../fab'
import { FabMenu, FabMenuItem } from '../fab-menu'
import { expect, it, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { h } from 'vue'
import { mount } from './mount'

it('uses the specified FAB sizes and gives the extended FAB room for its label', async () => {
  mount(() => h('div', { class: 'flex items-center gap-4 p-6' }, [
    h(Fab, { size: 'sm', ariaLabel: 'Small action' }),
    h(Fab, { ariaLabel: 'Medium action' }),
    h(Fab, { size: 'lg', ariaLabel: 'Large action' }),
    h(Fab, { size: 'md', extended: true }, () => 'Create project'),
  ]))

  for (const [name, side, radius] of [
    ['Small action', '56px', '16px'],
    ['Medium action', '80px', '20px'],
    ['Large action', '96px', '28px'],
  ]) {
    await expect.element(page.getByRole('button', { name })).toHaveStyle({
      width: side, height: side, borderRadius: radius,
    })
  }

  const extended = page.getByRole('button', { name: 'Create project' })
  await expect.element(extended).toHaveStyle({ height: '64px', paddingInline: '20px' })
  expect(extended.element().getBoundingClientRect().width).toBeGreaterThan(80)
})

it('opens a circular FAB menu and returns focus after Escape or selection', async () => {
  const select = vi.fn()
  mount(() => h('div', { class: 'flex items-end gap-5 p-6 pt-40' }, [
    h(FabMenu, {}, () => h(FabMenuItem, { onSelect: select }, () => 'New draft')),
    h('button', { type: 'button' }, 'Outside'),
  ]))

  const trigger = page.getByRole('button', { name: /^(Close actions|Actions)$/ })
  const item = page.getByRole('button', { name: 'New draft' })
  await expect.element(trigger).toHaveStyle({ borderRadius: '16px' })
  await trigger.click()
  await expect.element(trigger).toHaveAccessibleName('Close actions')
  await expect.element(trigger).toHaveAttribute('aria-expanded', 'true')
  await expect.poll(() => getComputedStyle(trigger.element()).borderRadius).toBe('28px')
  await userEvent.tab()
  await expect.element(item).toHaveFocus()
  await userEvent.keyboard('{Escape}')
  await expect.element(item).not.toBeInTheDocument()
  await expect.element(trigger).toHaveFocus()

  await trigger.click()
  await page.getByRole('button', { name: 'Outside' }).click()
  await expect.element(item).not.toBeInTheDocument()

  await trigger.click()
  await item.click()
  expect(select).toHaveBeenCalledExactlyOnceWith(expect.any(MouseEvent))
  await expect.element(trigger).toHaveAttribute('aria-expanded', 'false')
  await expect.element(trigger).toHaveFocus()
})
