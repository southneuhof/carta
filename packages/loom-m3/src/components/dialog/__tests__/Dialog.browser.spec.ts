import { expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { h, ref } from 'vue'
import {
  Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger,
} from '@southneuhof/loom-m3'
import type { DialogContentProps } from '@southneuhof/loom-m3'
import { mount } from '../../__tests__/mount'

function renderDialog(props: DialogContentProps = {}) {
  return [
    h(DialogTrigger, () => 'Open details'),
    h(DialogContent, props, () => [
      h(DialogTitle, () => 'Details'),
      h(DialogDescription, () => 'Review the changes.'),
      h(DialogClose, () => 'Done'),
    ]),
  ]
}

it('opens from its trigger, traps focus, and closes with either close control or Escape', async () => {
  const open = ref(false)
  mount(() => h('div', [
    h(Dialog, {
      open: open.value,
      'onUpdate:open': (value) => { open.value = value },
    }, () => renderDialog({ showClose: true })),
    h('button', 'Outside'),
  ]))

  const trigger = page.getByRole('button', { name: 'Open details' })
  const dialog = page.getByRole('dialog', { name: 'Details' })
  await trigger.click()
  await expect.element(dialog).toHaveAccessibleDescription('Review the changes.')
  await expect.element(dialog).toHaveAttribute('data-state', 'open')
  expect(open.value).toBe(true)

  const done = dialog.getByRole('button', { name: 'Done' })
  const close = dialog.getByRole('button', { name: 'Close' })
  await expect.element(done).toHaveFocus()
  await userEvent.keyboard('{Tab}{Tab}')
  await expect.element(done).toHaveFocus()
  await close.click()
  await expect.element(dialog).not.toBeInTheDocument()
  await expect.element(trigger).toHaveFocus()
  expect(open.value).toBe(false)

  await trigger.click()
  await userEvent.keyboard('{Escape}')
  await expect.element(dialog).not.toBeInTheDocument()
  await expect.element(trigger).toHaveFocus()
})

it.each([
  { closeOnEscape: false, closeOnOutsideClick: true },
  { closeOnEscape: true, closeOnOutsideClick: false },
])('keeps Escape and outside-click dismissal independent (%o)', async (props) => {
  mount(() => h(Dialog, { defaultOpen: true }, () => renderDialog(props)))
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

it('lays out a fullscreen dialog across the viewport', async () => {
  mount(() => h(Dialog, { defaultOpen: true }, () => renderDialog({ variant: 'fullscreen' })))

  const dialog = page.getByRole('dialog', { name: 'Details' })
  await expect.element(dialog).toHaveStyle({ borderRadius: '0px' })
  expect(dialog.element().getBoundingClientRect().toJSON()).toMatchObject({
    top: 0,
    left: 0,
    width: window.innerWidth,
    height: window.innerHeight,
  })
})
