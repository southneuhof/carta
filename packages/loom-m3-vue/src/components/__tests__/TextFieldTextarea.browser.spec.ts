import { Textarea, TextField } from '@southneuhof/loom-m3-vue'
import { expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { h, ref } from 'vue'
import { mount } from './mount'

it('floats an outlined label into its notch on focus and keeps it there when the field has a value', async () => {
  const value = ref('')
  mount(() => h('section', { class: 'p-6', 'aria-label': 'Fields' }, [
    h(TextField, {
      label: 'Project name',
      maxLength: 8,
      showCounter: true,
      modelValue: value.value,
      'onUpdate:modelValue': next => { value.value = next },
    }),
    h('button', 'Outside'),
  ]))

  const input = page.getByRole('textbox', { name: 'Project name' })
  const fields = page.getByRole('region', { name: 'Fields' })
  const label = fields.locator('[data-slot="text-field-label"]')
  const outline = fields.locator('[data-slot="text-field-outline"]')
  const notch = fields.locator('[data-slot="text-field-notch"]')
  const counter = fields.locator('[data-slot="text-field-counter"]')
  const outside = page.getByRole('button', { name: 'Outside' })

  await expect.element(label).toHaveStyle({ top: '28px', fontSize: '16px' })
  await expect.element(outline).toHaveStyle({ borderTopWidth: '1px' })
  expect(notch.element().getBoundingClientRect().width).toBe(0)

  await input.click()
  await expect.element(label).toHaveStyle({ top: '0px', fontSize: '12px' })
  await expect.element(outline).toHaveStyle({ borderTopWidth: '2px' })
  expect(notch.element().getBoundingClientRect().width).toBeGreaterThan(label.element().getBoundingClientRect().width)

  await input.fill('Atlas')
  await outside.click()
  expect(value.value).toBe('Atlas')
  await expect.element(label).toHaveStyle({ top: '0px' })
  await expect.element(outline).toHaveStyle({ borderTopWidth: '1px' })
  await expect.element(counter).toHaveTextContent('5/8')

  await input.clear()
  await outside.click()
  await expect.element(label).toHaveStyle({ top: '28px' })
})

it('floats a filled label and connects the error message to the input', async () => {
  mount(() => h('section', { 'aria-label': 'Fields' }, [
    h(TextField, {
      variant: 'filled',
      label: 'Email',
      supportingText: 'Use a work address.',
      errorText: 'Enter a valid email address.',
    }),
    h(TextField, { label: 'Account ID', disabled: true, modelValue: 'ABC' }),
    h('button', 'Outside'),
  ]))

  const email = page.getByRole('textbox', { name: 'Email' })
  const fields = page.getByRole('region', { name: 'Fields' })
  const label = fields.locator('[data-slot="text-field-label"]').and(page.getByText('Email', { exact: true }))
  const indicator = fields.locator('[data-slot="text-field-indicator"]')
  await expect.element(label).toHaveStyle({ top: '28px' })
  await expect.element(email).toHaveAttribute('aria-invalid', 'true')
  await expect.element(email).toHaveAccessibleDescription('Enter a valid email address.')
  await expect.element(page.getByRole('textbox', { name: 'Account ID' })).toBeDisabled()

  await email.click()
  await expect.element(label).toHaveStyle({ top: '8px', fontSize: '12px' })
  await expect.element(indicator).toHaveStyle({ scale: '1 2' })

  await email.fill('team@example.test')
  await page.getByRole('button', { name: 'Outside' }).click()
  await expect.element(label).toHaveStyle({ top: '8px', fontSize: '12px' })
  await expect.poll(() => indicator.element().getBoundingClientRect().height).toBe(1)
})

it('grows an auto-resizing textarea for multiline input and shrinks after clearing', async () => {
  mount(() => h(Textarea, { label: 'Notes', rows: 2, autoResize: true }))
  const notes = page.getByRole('textbox', { name: 'Notes' })
  const height = () => notes.element().getBoundingClientRect().height
  const initial = height()
  expect(initial).toBe(48)

  await notes.fill('One\nTwo\nThree\nFour\nFive')
  await expect.poll(height).toBe(120)

  await notes.clear()
  await expect.poll(height).toBe(initial)
})

it('forwards descriptions, native constraints, and input classes to the native fields', async () => {
  mount(() => h('div', [
    h('p', { id: 'instructions' }, 'Visible to your team.'),
    h(TextField, {
      label: 'Title',
      required: true,
      name: 'title',
      inputClass: ['text-sm', 'text-lg'],
      supportingText: 'Use a short title.',
      'aria-describedby': 'instructions',
    }),
    h(Textarea, {
      label: 'Summary',
      readonly: true,
      name: 'summary',
      rows: 2,
      modelValue: 'Quarterly results',
      'aria-describedby': 'instructions',
    }),
  ]))

  const title = page.getByRole('textbox', { name: 'Title' })
  await expect.element(title).toBeRequired()
  await expect.element(title).toHaveAttribute('name', 'title')
  await expect.element(title).toHaveAccessibleDescription('Visible to your team. Use a short title.')
  await expect.element(title).toHaveStyle({ fontSize: '18px' })

  const summary = page.getByRole('textbox', { name: 'Summary' })
  await expect.element(summary).toHaveAttribute('readonly')
  await expect.element(summary).toHaveAttribute('rows', '2')
  await expect.element(summary).toHaveAccessibleDescription('Visible to your team.')
  await expect.element(summary).toHaveValue('Quarterly results')
})
