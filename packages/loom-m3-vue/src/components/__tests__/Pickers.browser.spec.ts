import { expect, it, onTestFinished, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { h, ref } from 'vue'
import { DatePicker, DateRangePicker } from '../date-picker'
import type { DatePickerRange } from '../date-picker'
import { DialogTrigger } from '../dialog'
import { TimePicker, TimePickerDialog } from '../time-picker'
import type { TimePickerMode } from '../time-picker'
import { mount } from './mount'

const day = (date: string) => page.getByRole('application').locator(`[data-slot="date-picker-cell"][data-value="${date}"]`)

it('selects an inline ISO date and stops keyboard movement at the date bounds', async () => {
  const value = ref<string>()
  mount(() => h(DatePicker, {
    modelValue: value.value,
    'onUpdate:modelValue': next => { value.value = next },
    minValue: '2025-05-12',
    maxValue: '2025-05-16',
    label: 'Start date',
  }))

  await expect.element(page.getByRole('application', { name: 'Start date' })).toBeVisible()
  await expect.element(page.getByRole('grid', { name: 'May 2025' })).toHaveStyle({ tableLayout: 'fixed' })
  await expect.element(day('2025-05-11')).toHaveAttribute('aria-disabled', 'true')
  await expect.element(day('2025-05-17')).toHaveAttribute('aria-disabled', 'true')
  await day('2025-05-15').click()
  await userEvent.keyboard('{ArrowRight}{ArrowRight}{Enter}')
  await expect.element(day('2025-05-16')).toHaveFocus()
  await expect.element(day('2025-05-16')).toHaveAttribute('data-selected', 'true')
  expect(value.value).toBe('2025-05-16')
})

it('commits a modal draft on OK and discards a later draft on Cancel', async () => {
  const { innerWidth, innerHeight } = window
  onTestFinished(() => page.viewport(innerWidth, innerHeight))
  await page.viewport(1024, 768)

  const value = ref('2025-05-12')
  const update = vi.fn((next: string | undefined) => { if (next) value.value = next })
  mount(() => h(DatePicker, {
    mode: 'modal',
    label: 'Due date',
    modelValue: value.value,
    'onUpdate:modelValue': update,
  }))

  const trigger = page.getByRole('button', { name: /^Due date,/ })
  const dialog = page.getByRole('dialog', { name: 'Due date', exact: true })

  await trigger.click()
  await expect.element(dialog).toBeInTheDocument()
  const panel = dialog.element()
  expect(getComputedStyle(panel).backgroundColor).toBe('rgba(0, 0, 0, 0)')
  expect(getComputedStyle(panel).boxShadow).toBe('none')
  expect(getComputedStyle(panel, '::before').boxShadow).not.toBe('none')
  await day('2025-05-15').click()
  await expect.element(day('2025-05-15')).toHaveAttribute('data-selected', 'true')
  expect(update).not.toHaveBeenCalled()
  await dialog.getByRole('button', { name: 'OK' }).click()
  await expect.element(trigger).toHaveFocus()
  await expect.element(trigger).toHaveTextContent('2025-05-15')
  expect(update).toHaveBeenCalledExactlyOnceWith('2025-05-15')

  await trigger.click()
  await day('2025-05-20').click()
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect.element(dialog).not.toBeInTheDocument()
  await expect.element(trigger).toHaveTextContent('2025-05-15')
  expect(update).toHaveBeenCalledTimes(1)
})

it('keeps a docked date open and preserves text input focus while typing a valid date', async () => {
  const value = ref('2025-05-12')
  const invalid = vi.fn()
  mount(() => h(DatePicker, {
    mode: 'docked',
    label: 'Follow-up date',
    modelValue: value.value,
    'onUpdate:modelValue': next => { if (next) value.value = next },
    onInvalid: invalid,
  }))

  const field = page.getByRole('textbox', { name: 'Follow-up date' })
  const calendar = page.getByRole('application', { name: 'Follow-up date' })
  await field.click()
  await expect.element(calendar).toBeVisible()
  await expect.element(field).toHaveFocus()
  await field.fill('2025-02-30')
  await expect.element(field).toHaveAttribute('aria-invalid', 'true')
  expect(value.value).toBe('2025-05-12')
  await field.click()
  await field.fill('2025-02-27')
  await expect.element(calendar).toBeVisible()
  await expect.element(field).toHaveFocus()
  expect(invalid).toHaveBeenLastCalledWith(false)
  expect(value.value).toBe('2025-02-27')
})

it('waits for both endpoints and publishes an ordered ISO range', async () => {
  const value = ref<DatePickerRange>()
  mount(() => h(DateRangePicker, {
    modelValue: value.value,
    'onUpdate:modelValue': next => { value.value = next },
    minValue: '2025-05-01',
    maxValue: '2025-05-31',
    label: 'Travel dates',
  }))

  await day('2025-05-20').click()
  expect(value.value).toBeUndefined()
  await day('2025-05-18').click()
  expect(value.value).toEqual(['2025-05-18', '2025-05-20'])
  await expect.element(day('2025-05-18')).toHaveAttribute('data-selection-start')
  await expect.element(day('2025-05-19')).toHaveAttribute('data-selected', 'true')
  await expect.element(day('2025-05-20')).toHaveAttribute('data-selection-end')
})

it('selects a whole week using the locale and rejects a week that crosses a bound', async () => {
  const value = ref<DatePickerRange>()
  mount(() => h(DateRangePicker, {
    modelValue: value.value,
    'onUpdate:modelValue': next => { value.value = next },
    unit: 'week',
    locale: 'en-GB',
    minValue: '2025-05-13',
    maxValue: '2025-05-31',
  }))

  await expect.element(day('2025-05-15')).toHaveAttribute('aria-disabled', 'true')
  await day('2025-05-21').click()
  expect(value.value).toEqual(['2025-05-19', '2025-05-25'])
  await expect.element(day('2025-05-25')).toHaveAttribute('data-week-end')
})

it('switches from the dial to keyboard entry while preserving seconds and rejecting invalid minutes', async () => {
  const value = ref('12:15:37')
  const mode = ref<TimePickerMode>('dial')
  const valid = vi.fn()
  mount(() => h(TimePicker, {
    modelValue: value.value,
    'onUpdate:modelValue': next => { if (next) value.value = next },
    mode: mode.value,
    'onUpdate:mode': next => { mode.value = next },
    'onUpdate:valid': valid,
    hourCycle: 24,
    locale: 'en-US',
  }))

  await userEvent.tab()
  await userEvent.tab()
  const hours = page.getByRole('slider', { name: 'Clock hours' })
  await userEvent.tab()
  await expect.element(hours).toHaveFocus()
  await userEvent.keyboard('{ArrowUp}{Enter}{ArrowRight}')
  expect(value.value).toBe('13:16:37')

  await page.getByRole('button', { name: 'Switch to keyboard input' }).click()
  const hour = page.getByRole('textbox', { name: 'Hour' })
  const minute = page.getByRole('textbox', { name: 'Minute' })
  await expect.element(hour).toHaveFocus()
  await minute.fill('61')
  await expect.element(minute).toHaveAttribute('aria-invalid', 'true')
  expect(valid).toHaveBeenLastCalledWith(false)
  expect(value.value).toBe('13:16:37')
  await minute.fill('08')
  expect(valid).toHaveBeenLastCalledWith(true)
  expect(value.value).toBe('13:08:37')
})

it('publishes a time dialog change only after confirmation', async () => {
  const value = ref('00:05:30')
  const confirm = vi.fn()
  const cancel = vi.fn()
  mount(() => h(TimePickerDialog, {
    modelValue: value.value,
    'onUpdate:modelValue': next => { if (next) value.value = next },
    mode: 'input',
    hourCycle: 12,
    onConfirm: confirm,
    onCancel: cancel,
  }, { trigger: () => h(DialogTrigger, null, () => 'Set time') }))

  const trigger = page.getByRole('button', { name: 'Set time' })
  const dialog = page.getByRole('dialog', { name: 'Select time' })
  await trigger.click()
  await dialog.getByRole('button', { name: 'PM' }).click()
  expect(value.value).toBe('00:05:30')
  await dialog.getByRole('button', { name: 'OK' }).click()
  expect(confirm).toHaveBeenCalledExactlyOnceWith('12:05:30')
  expect(value.value).toBe('12:05:30')

  await trigger.click()
  await dialog.getByRole('textbox', { name: 'Hour' }).fill('4')
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  expect(cancel).toHaveBeenCalledOnce()
  expect(value.value).toBe('12:05:30')
})
