import { SearchBar } from '@southneuhof/loom-m3-vue/components/search-bar'
import { expect, it, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { h, ref } from 'vue'
import { mount } from './mount'

it('updates the search model, submits with Enter, and clears the query', async () => {
  const query = ref('')
  const submit = vi.fn()
  const clear = vi.fn()
  const submitForm = vi.fn((event: Event) => event.preventDefault())
  mount(() => h('form', { class: 'w-96', onSubmit: submitForm }, [
    h(SearchBar, {
      class: 'w-72',
      modelValue: query.value,
      'onUpdate:modelValue': value => { query.value = value },
      'aria-label': 'Find files',
      onSubmit: submit,
      onClear: clear,
    }),
    h('button', { type: 'submit' }, 'Save'),
  ]))

  const search = page.getByRole('search')
  const input = search.getByRole('searchbox', { name: 'Find files' })
  const clearButton = search.getByRole('button', { name: 'Clear search' })
  await expect.element(search).toHaveStyle({ width: '288px', height: '56px', gap: '16px' })
  await expect.element(clearButton).not.toBeInTheDocument()
  await input.fill('Quarterly report')
  expect(query.value).toBe('Quarterly report')
  await userEvent.keyboard('{Enter}')
  expect(submit).toHaveBeenCalledExactlyOnceWith('Quarterly report')
  expect(submitForm).not.toHaveBeenCalled()
  await clearButton.click()
  expect(clear).toHaveBeenCalledTimes(1)
  expect(query.value).toBe('')
  await expect.element(input).toHaveValue('')
  await expect.element(input).toHaveFocus()
})

it('uses an external label and honors a keydown handler on the input', async () => {
  const submit = vi.fn()
  const keydown = vi.fn((event: KeyboardEvent) => {
    if (event.key === 'Enter') event.preventDefault()
  })
  mount(() => h('div', [
    h('label', { id: 'location-label', for: 'location-search' }, 'Location'),
    h(SearchBar, {
      id: 'location-search',
      role: 'combobox',
      'aria-labelledby': 'location-label',
      'aria-expanded': false,
      onKeydown: keydown,
      onSubmit: submit,
    }),
  ]))

  const input = page.getByRole('combobox', { name: 'Location' })
  await page.getByText('Location').click()
  await expect.element(input).toHaveFocus()
  await userEvent.keyboard('{Enter}')
  expect(keydown).toHaveBeenCalledTimes(1)
  expect(submit).not.toHaveBeenCalled()
})

it('dims the entire search bar only while it is disabled', async () => {
  const disabled = ref(true)
  mount(() => h(SearchBar, { disabled: disabled.value, modelValue: 'Quarterly report' }))

  const bar = page.getByRole('search')
  const input = bar.getByRole('searchbox')
  const clear = bar.getByRole('button', { name: 'Clear search' })
  await expect.element(input).toBeDisabled()
  await expect.element(clear).toBeDisabled()
  await expect.element(bar).toHaveStyle({ opacity: '0.38' })
  expect(getComputedStyle(input.element()).color).toBe(getComputedStyle(bar.element()).color)
  expect(getComputedStyle(clear.element()).opacity).toBe('1')

  disabled.value = false
  await expect.element(input).toBeEnabled()
  await expect.element(bar).toHaveStyle({ opacity: '1' })
})
