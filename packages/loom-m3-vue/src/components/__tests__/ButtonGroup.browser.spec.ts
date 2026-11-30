import { expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { h, ref } from 'vue'
import { ButtonGroup, ButtonGroupItem } from '../button-group'
import { mount } from './mount'

it('moves focus with ArrowRight and replaces or clears a single selection', async () => {
  const selection = ref<string | string[] | undefined>('day')
  mount(() => h(ButtonGroup, {
    modelValue: selection.value,
    'onUpdate:modelValue': (value) => { selection.value = value },
  }, () => [
    h(ButtonGroupItem, { value: 'day' }, () => 'Day'),
    h(ButtonGroupItem, { value: 'week' }, () => 'Week'),
  ]))

  const day = page.getByRole('button', { name: 'Day' })
  const week = page.getByRole('button', { name: 'Week' })
  await userEvent.tab()
  await expect.element(day).toHaveFocus()
  await userEvent.keyboard('{ArrowRight}')
  await expect.element(week).toHaveFocus()
  expect(selection.value).toBe('day')

  await userEvent.keyboard('{Space}')
  await expect.element(week).toHaveAttribute('aria-pressed', 'true')
  await expect.element(day).toHaveAttribute('aria-pressed', 'false')
  expect(selection.value).toBe('week')

  await userEvent.keyboard('{Space}')
  await expect.element(week).toHaveAttribute('aria-pressed', 'false')
  expect(selection.value).toBeUndefined()
})

it('adds and removes independent values in a multiple-selection group', async () => {
  const selection = ref<string | string[] | undefined>([])
  mount(() => h(ButtonGroup, {
    type: 'multiple',
    modelValue: selection.value,
    'onUpdate:modelValue': (value) => { selection.value = value },
  }, () => [
    h(ButtonGroupItem, { value: 'bold' }, () => 'Bold'),
    h(ButtonGroupItem, { value: 'italic' }, () => 'Italic'),
  ]))

  const bold = page.getByRole('button', { name: 'Bold' })
  const italic = page.getByRole('button', { name: 'Italic' })
  await italic.click()
  await bold.click()
  await expect.element(bold).toHaveAttribute('aria-pressed', 'true')
  await expect.element(italic).toHaveAttribute('aria-pressed', 'true')
  expect(selection.value).toEqual(['italic', 'bold'])
  await bold.click()
  await expect.element(bold).toHaveAttribute('data-state', 'off')
  expect(selection.value).toEqual(['italic'])
})

it('rounds the outside edges and rounds every corner of the selected connected item', async () => {
  mount(() => h(ButtonGroup, { variant: 'connected', size: 'md' }, () => [
    h(ButtonGroupItem, { value: 'first' }, () => 'First'),
    h(ButtonGroupItem, { value: 'middle' }, () => 'Middle'),
    h(ButtonGroupItem, { value: 'last' }, () => 'Last'),
  ]))

  const first = page.getByRole('button', { name: 'First' })
  const middle = page.getByRole('button', { name: 'Middle' })
  const last = page.getByRole('button', { name: 'Last' })
  await expect.element(first).toHaveStyle({ borderRadius: '28px 8px 8px 28px' })
  await expect.element(middle).toHaveStyle({ borderRadius: '8px' })
  await expect.element(last).toHaveStyle({ borderRadius: '8px 28px 28px 8px' })

  await middle.click()
  await expect.element(middle).toHaveAttribute('data-state', 'on')
  await expect.element(middle).toHaveStyle({ borderRadius: '28px' })
})

it('expands a standard action while pressed and releases it without selection', async () => {
  let activations = 0
  mount(() => h(ButtonGroup, { type: 'none', size: 'md' }, () =>
    h(ButtonGroupItem, { onClick: () => { activations++ } }, () => 'Refresh')))

  const action = page.getByRole('button', { name: 'Refresh' })
  await expect.element(action).toHaveStyle({ paddingInline: '24px', borderRadius: '28px' })
  await userEvent.tab()
  await expect.element(action).toHaveFocus()
  await userEvent.keyboard('{Space>}')
  try {
    await expect.element(action).toHaveStyle({ paddingInline: '30px', borderRadius: '12px' })
  } finally {
    await userEvent.keyboard('{/Space}')
  }
  await expect.element(action).toHaveStyle({ paddingInline: '24px', borderRadius: '28px' })
  await expect.element(action).not.toHaveAttribute('aria-pressed')
  expect(activations).toBe(1)
})
