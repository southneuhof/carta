import { expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { h, ref } from 'vue'
import { Combobox, ComboboxAnchor, ComboboxCancel, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxTrigger } from '../combobox'
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger } from '../select'
import { mount } from './mount'

it('selects by keyboard, preserves the label and error description, and matches the trigger width as it resizes', async () => {
  const choice = ref('us')
  const width = ref(300)
  const motionStates: string[] = []
  const choices: string[] = []
  mount(() => h('div', { style: { width: `${width.value}px` } }, [
    h(Select, {
      modelValue: choice.value,
      'onUpdate:modelValue': value => { choice.value = value },
    }, () => [
      h(SelectTrigger, { label: 'Country', errorText: 'Select a shipping country' }, {
        'trailing-icon': () => h('span', '⇩'),
      }),
      h(SelectContent, {
        matchWidth: true,
        onTransitionstart: (event: TransitionEvent) => {
          const target = event.currentTarget
          if (target instanceof HTMLElement && target === event.target && event.propertyName === 'opacity') {
            motionStates.push(target.hasAttribute('data-open') ? 'open' : 'closed')
          }
        },
      }, () => h(SelectGroup, () => [
        h(SelectLabel, () => 'North America'),
        h(SelectItem, { value: 'us' }, () => 'United States'),
        h(SelectItem, { value: 'mx', disabled: true }, () => 'Mexico'),
        h(SelectItem, {
          value: 'ca',
          onSelect: event => { choices.push(event.detail.value ?? '') },
        }, { default: () => 'Canada', indicator: () => h('span', '✓') }),
      ])),
    ]),
  ]))

  const trigger = page.getByRole('combobox', { name: 'Country' })
  await expect.element(trigger).toHaveTextContent('United States')
  await expect.element(trigger).toHaveAttribute('aria-invalid', 'true')
  await expect.element(trigger).toHaveAccessibleDescription('Select a shipping country')
  trigger.element().focus()
  await userEvent.keyboard('{ArrowDown}')
  const floating = page.getByRole('listbox')
  await expect.element(floating).toBeVisible()
  const outline = trigger.element().parentElement?.querySelector('[data-slot="select-outline"]')
  await expect.poll(() => outline && getComputedStyle(outline).borderTopWidth).toBe('2px')
  await expect.poll(() => getComputedStyle(floating.element()).getPropertyValue('--m3-trigger-width')).toBe('300px')
  expect(floating.element().getBoundingClientRect().width).toBe(300)
  width.value = 337
  await expect.poll(() => getComputedStyle(floating.element()).getPropertyValue('--m3-trigger-width')).toBe('337px')
  expect(floating.element().getBoundingClientRect().width).toBe(337)
  await expect.poll(() => motionStates).toContain('open')
  await userEvent.keyboard('{End}{Enter}')
  await expect.element(trigger).toHaveTextContent('Canada')
  expect(choice.value).toBe('ca')
  expect(choices).toEqual(['ca'])
  await expect.element(trigger).toHaveFocus()
  await expect.poll(() => motionStates).toContain('closed')
})

it('toggles multiple Select values and lets the select event prevent a choice', async () => {
  const choices = ref(['a'])
  mount(() => h(Select<true>, {
    multiple: true,
    modelValue: choices.value,
    'onUpdate:modelValue': value => { choices.value = value },
  }, () => [
    h(SelectTrigger, { label: 'Letters', placeholder: 'Pick letters' }),
    h(SelectContent, () => [
      h(SelectItem, { value: 'a' }, () => 'Alpha'),
      h(SelectItem, { value: 'b' }, () => 'Beta'),
      h(SelectItem, { value: 'c', onSelect: event => event.preventDefault() }, () => 'Gamma'),
    ]),
  ]))

  await page.getByRole('combobox', { name: 'Letters' }).click()
  const alpha = page.getByRole('option', { name: 'Alpha' })
  const beta = page.getByRole('option', { name: 'Beta' })
  const gamma = page.getByRole('option', { name: 'Gamma' })
  await expect.element(alpha).toHaveAttribute('aria-selected', 'true')
  await beta.click()
  await expect.element(beta).toHaveAttribute('aria-selected', 'true')
  await gamma.click()
  await expect.element(gamma).toHaveAttribute('aria-selected', 'false')
  await alpha.click()
  await expect.element(alpha).toHaveAttribute('aria-selected', 'false')
  expect(choices.value).toEqual(['b'])
})

it('keeps the selected value and icon below the floated label in a filled Select', async () => {
  mount(() => h(Select, { defaultValue: 'weekly' }, () => [
    h(SelectTrigger, { variant: 'filled', label: 'Frequency' }),
    h(SelectContent, () => h(SelectItem, { value: 'weekly' }, () => 'Weekly')),
  ]))

  const trigger = page.getByRole('combobox', { name: 'Frequency' })
  const label = page.getByText('Frequency', { exact: true }).element()
  const value = trigger.getByText('Weekly', { exact: true }).element()
  const icon = trigger.locator('svg').element()
  expect(label.getBoundingClientRect().bottom).toBeLessThanOrEqual(value.getBoundingClientRect().top)
  expect(value.getBoundingClientRect().top).toBe(icon.getBoundingClientRect().top)
})

it('filters Combobox options, applies a keyboard choice, and anchors the popup to the full field', async () => {
  const value = ref<string | null>(null)
  const query = ref('')
  const selected: string[] = []
  mount(() => h('div', { style: { width: '320px' } }, [
    h(Combobox<string | null>, {
      modelValue: value.value,
      openOnClick: true,
      'onUpdate:modelValue': next => { if (!Array.isArray(next)) value.value = next ?? null },
    }, () => [
      h(ComboboxAnchor, () => [
        h(ComboboxInput, {
          'aria-label': 'Fruit',
          modelValue: query.value,
          'onUpdate:modelValue': next => { query.value = next },
        }),
        h(ComboboxTrigger),
      ]),
      h(ComboboxContent, { matchWidth: true }, () => [
        h(ComboboxEmpty),
        h(ComboboxItem, { value: 'apple' }, () => 'Apple'),
        h(ComboboxItem, {
          value: 'banana',
          onSelect: event => { if (event.detail.value) selected.push(event.detail.value) },
        }, () => 'Banana'),
      ]),
    ]),
  ]))

  const input = page.getByRole('combobox', { name: 'Fruit' })
  await input.click()
  const content = page.getByRole('listbox')
  await expect.element(content).toBeVisible()
  await expect.poll(() => getComputedStyle(content.element()).getPropertyValue('--m3-trigger-width')).toBe('320px')
  expect(content.element().getBoundingClientRect().width).toBe(320)
  await input.fill('peach')
  await expect.element(page.getByText('No options')).toBeVisible()
  await input.fill('ban')
  await expect.element(page.getByRole('option', { name: 'Apple' })).not.toBeInTheDocument()
  await expect.element(page.getByRole('option', { name: 'Banana' })).toBeVisible()
  await userEvent.keyboard('{Enter}')
  await expect.element(input).toHaveValue('Banana')
  await expect.element(input, { timeout: 3000 }).toHaveAttribute('aria-expanded', 'false')
  expect(query.value).toBe('Banana')
  expect(value.value).toBe('banana')
  expect(selected).toEqual(['banana'])
})

it('keeps the multiple Combobox query on select and blur, then clears search without clearing selected values', async () => {
  const choices = ref<string[]>([])
  mount(() => h('div', { style: { width: '320px' } }, [
    h(Combobox<string, true>, {
      modelValue: choices.value,
      multiple: true,
      ignoreFilter: true,
      openOnFocus: true,
      resetSearchTermOnBlur: false,
      resetSearchTermOnSelect: false,
      'onUpdate:modelValue': next => { if (Array.isArray(next)) choices.value = next },
    }, () => [
      h(ComboboxAnchor, { variant: 'filled' }, () => [
        h(ComboboxInput, { 'aria-label': 'Cities' }),
        h(ComboboxCancel),
      ]),
      h(ComboboxContent, () => [
        h(ComboboxItem, { value: 'la' }, () => 'Los Angeles'),
        h(ComboboxItem, { value: 'ny' }, () => 'New York'),
      ]),
    ]),
    h('button', { style: { position: 'fixed', top: '200px', right: '16px' } }, 'Outside'),
  ]))

  const input = page.getByRole('combobox', { name: 'Cities' })
  input.element().focus()
  await expect.element(page.getByRole('listbox')).toBeVisible()
  await input.fill('remote')
  await page.getByRole('option', { name: 'New York' }).click()
  await page.getByRole('option', { name: 'Los Angeles' }).click()
  await expect.element(input).toHaveValue('remote')
  expect(choices.value).toEqual(['ny', 'la'])
  await page.getByRole('button', { name: 'Outside' }).click()
  await expect.element(input, { timeout: 3000 }).toHaveAttribute('aria-expanded', 'false')
  await expect.element(input).toHaveValue('remote')
  await page.getByRole('button', { name: 'Clear search' }).click()
  await expect.element(input, { timeout: 3000 }).toHaveValue('')
  await expect.element(input).toHaveFocus()
  expect(choices.value).toEqual(['ny', 'la'])
})
