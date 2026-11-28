import { DatePicker, Slider } from '@southneuhof/loom-m3'
import { expect, it, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { h, ref } from 'vue'
import { mount } from './mount'

it('moves the slider by one step with the keyboard and shows the current value and stops', async () => {
  const value = ref([4])
  mount(() => h('div', { class: 'w-80 p-8 pt-12' }, h(Slider, {
    modelValue: value.value,
    'onUpdate:modelValue': next => { value.value = next },
    max: 10,
    step: 2,
    showStops: true,
    ariaLabel: 'Volume',
  })))

  const thumb = page.getByRole('slider', { name: 'Volume' })
  const indicator = thumb.locator('[data-slot="slider-value-indicator"]')
  await expect.element(thumb).toHaveAttribute('aria-valuenow', '4')
  await expect.element(indicator).not.toBeVisible()
  expect(document.querySelectorAll('[data-slot="slider-stop"]')).toHaveLength(6)
  await userEvent.tab()
  await expect.element(thumb).toHaveFocus()
  await userEvent.keyboard('{ArrowRight}')
  await expect.element(thumb).toHaveAttribute('aria-valuenow', '6')
  await expect.element(indicator).toBeVisible()
  await expect.element(indicator).toHaveTextContent('6')
  expect(value.value).toEqual([6])
})

it('selects an inline date as an ISO string and enforces both date bounds', async () => {
  const value = ref<string>()
  mount(() => h(DatePicker, {
    modelValue: value.value,
    'onUpdate:modelValue': next => { value.value = next },
    minValue: '2025-05-12',
    maxValue: '2025-05-16',
    label: 'Start date',
  }))

  const calendar = page.getByRole('application')
  const day = (date: string) => calendar.locator(`[data-slot="date-picker-cell"][data-value="${date}"]`)
  await expect.element(day('2025-05-11')).toHaveAttribute('aria-disabled', 'true')
  await expect.element(day('2025-05-17')).toHaveAttribute('aria-disabled', 'true')

  await day('2025-05-14').click()
  expect(value.value).toBe('2025-05-14')
  await expect.element(day('2025-05-14')).toHaveAttribute('data-selected', 'true')

  await day('2025-05-16').click()
  await userEvent.keyboard('{ArrowRight}')
  await expect.element(day('2025-05-16')).toHaveFocus()
  expect(value.value).toBe('2025-05-16')
})

it('commits a modal draft on OK and discards a new draft on Cancel', async () => {
  const value = ref('2025-05-12')
  const update = vi.fn((date: string | undefined) => { if (date) value.value = date })
  mount(() => h(DatePicker, {
    mode: 'modal',
    label: 'Due date',
    modelValue: value.value,
    'onUpdate:modelValue': update,
  }))

  const trigger = page.getByRole('button', { name: /^Due date,/ })
  const dialog = page.getByRole('dialog', { name: 'Due date' })
  const day = (date: string) => dialog.locator(`[data-slot="date-picker-cell"][data-value="${date}"]`)
  await trigger.click()
  await expect.element(dialog).toBeVisible()
  await day('2025-05-15').click()
  await expect.element(day('2025-05-15')).toHaveAttribute('data-selected', 'true')
  expect(update).not.toHaveBeenCalled()
  await dialog.getByRole('button', { name: 'OK' }).click()
  await expect.element(dialog).not.toBeInTheDocument()
  await expect.element(trigger).toHaveTextContent('2025-05-15')
  expect(update).toHaveBeenCalledExactlyOnceWith('2025-05-15')

  await trigger.click()
  await day('2025-05-20').click()
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect.element(trigger).toHaveFocus()
  await expect.element(trigger).toHaveTextContent('2025-05-15')
  expect(update).toHaveBeenCalledTimes(1)

  await trigger.click()
  await expect.element(day('2025-05-15')).toHaveAttribute('data-selected', 'true')
})
