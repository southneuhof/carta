import { expect, it, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { h, ref } from 'vue'
import { SplitButton, SplitButtonMenuItem } from '@southneuhof/loom-m3'
import { mount } from '../../__tests__/mount'

it('runs the leading action without opening the menu', async () => {
  const click = vi.fn()
  mount(() => h(SplitButton, { onClick: click }, {
    default: () => 'Save',
    menu: () => h(SplitButtonMenuItem, () => 'Save copy'),
  }))

  await page.getByRole('button', { name: 'Save', exact: true }).click()
  expect(click).toHaveBeenCalledTimes(1)
  await expect.element(page.getByRole('button', { name: 'More options' })).toHaveAttribute('aria-expanded', 'false')
  await expect.element(page.getByRole('menu')).not.toBeInTheDocument()
})

it('rounds the open trigger, rotates its chevron, and closes on selection or Escape', async () => {
  const open = ref(false)
  const select = vi.fn()
  const click = vi.fn()
  mount(() => h(SplitButton, {
    open: open.value,
    'onUpdate:open': (value) => { open.value = value },
    onClick: click,
  }, {
    default: () => 'Save',
    menu: () => h(SplitButtonMenuItem, { onSelect: select }, () => 'Save copy'),
  }))

  const trigger = page.getByRole('button', { name: 'More options', includeHidden: true })
  const chevron = trigger.locator('[data-slot="split-button-trailing-icon"]')
  await expect.element(trigger).toHaveStyle({ borderRadius: '4px 20px 20px 4px' })
  await expect.element(chevron).toHaveStyle({ transform: 'none' })

  await trigger.click()
  await expect.element(trigger).toHaveAttribute('aria-expanded', 'true')
  await expect.element(trigger).toHaveAttribute('data-state', 'open')
  await expect.element(trigger).toHaveStyle({ borderRadius: '20px' })
  await expect.element(chevron).toHaveStyle({ transform: 'matrix(-1, 0, 0, -1, 0, 0)' })
  expect(open.value).toBe(true)

  await page.getByRole('menuitem', { name: 'Save copy' }).click()
  expect(select).toHaveBeenCalledTimes(1)
  await expect.element(trigger).toHaveAttribute('aria-expanded', 'false')
  await expect.element(page.getByRole('menu')).not.toBeInTheDocument()

  await trigger.click()
  await expect.element(page.getByRole('menu')).toBeVisible()
  await userEvent.keyboard('{Escape}')
  await expect.element(trigger).toHaveAttribute('aria-expanded', 'false')
  await expect.element(trigger).toHaveFocus()
  await expect.element(page.getByRole('menu')).not.toBeInTheDocument()
  expect(open.value).toBe(false)
  expect(click).not.toHaveBeenCalled()
})

it('uses error container colors for both tonal segments', async () => {
  mount(() => h(SplitButton, { tone: 'error', variant: 'tonal', menuAriaLabel: 'More removal options' }, () => 'Remove'))

  await expect.element(page.elementLocator(document.body).locator('[data-slot="split-button"]')).toHaveAttribute('data-tone', 'error')
  for (const name of ['Remove', 'More removal options']) {
    await expect.element(page.getByRole('button', { name, exact: true }))
      .toHaveStyle({ backgroundColor: 'rgb(249, 222, 220)', color: 'rgb(65, 14, 11)' })
  }
})
