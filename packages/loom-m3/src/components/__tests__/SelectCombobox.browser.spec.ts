import {
  Combobox, ComboboxAnchor, ComboboxCancel, ComboboxContent, ComboboxEmpty, ComboboxGroup, ComboboxInput, ComboboxItem,
  ComboboxTrigger, Select, SelectContent, SelectGroup, SelectItem, SelectTrigger,
} from '@southneuhof/loom-m3'
import { expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { h, ref } from 'vue'
import { mount } from './mount'

it('opens Select, rotates the chevron, selects an option, and restores focus on Escape', async () => {
  const value = ref<string>()
  mount(() => h(Select, {
    modelValue: value.value,
    'onUpdate:modelValue': next => { value.value = next },
  }, () => [
    h(SelectTrigger, { label: 'Shipping', placeholder: 'Choose a method', errorText: 'Choose a shipping method.' }),
    h(SelectContent, { layout: 'grouped' }, () => [
      h(SelectGroup, () => h(SelectItem, { value: 'standard' }, () => 'Standard')),
      h(SelectGroup, () => h(SelectItem, { value: 'express' }, () => 'Express')),
    ]),
  ]))

  const trigger = page.getByRole('combobox', { name: 'Shipping' })
  const openTrigger = page.getByRole('combobox', { includeHidden: true })
  const icon = openTrigger.locator('[data-slot="select-trigger-icon"]')
  await expect.element(trigger).toHaveAttribute('aria-invalid', 'true')
  await expect.element(trigger).toHaveAccessibleDescription('Choose a shipping method.')
  await expect.element(icon).toHaveStyle({ rotate: 'none' })

  await trigger.click()
  await expect.element(icon).toHaveStyle({ rotate: '180deg' })
  const groups = page.getByRole('listbox').getByRole('group')
  const firstCard = groups.nth(0).element().getBoundingClientRect()
  const lastCard = groups.nth(1).element().getBoundingClientRect()
  expect(lastCard.top - firstCard.bottom).toBe(2)
  await page.getByRole('option', { name: 'Express' }).click()
  expect(value.value).toBe('express')
  await expect.element(trigger).toHaveTextContent('Express')

  await trigger.click()
  await expect.element(page.getByRole('option', { name: 'Express' })).toHaveAttribute('aria-selected', 'true')
  await userEvent.keyboard('{Escape}')
  await expect.element(trigger).toHaveFocus()
  await expect.element(icon).toHaveStyle({ rotate: 'none' })
  await expect.element(page.getByRole('listbox')).not.toBeInTheDocument()
})

it('adds and removes Select values independently in multiple mode', async () => {
  const value = ref<string[]>([])
  mount(() => h(Select, {
    multiple: true,
    modelValue: value.value,
    'onUpdate:modelValue': next => { value.value = next ?? [] },
  }, () => [
    h(SelectTrigger, { label: 'Delivery methods' }),
    h(SelectContent, () => [
      h(SelectItem, { value: 'standard' }, () => 'Standard'),
      h(SelectItem, { value: 'express' }, () => 'Express'),
    ]),
  ]))

  await page.getByRole('combobox', { name: 'Delivery methods' }).click()
  const standard = page.getByRole('option', { name: 'Standard' })
  const express = page.getByRole('option', { name: 'Express' })
  await standard.click()
  await express.click()
  expect(value.value).toEqual(['standard', 'express'])

  await standard.click()
  expect(value.value).toEqual(['express'])
  await expect.element(standard).toHaveAttribute('aria-selected', 'false')
  await expect.element(express).toHaveAttribute('aria-selected', 'true')
})

const cities = ['Berlin', 'Lisbon', 'Oslo']

function cityOptions() {
  return [
    h(ComboboxEmpty, () => 'No matching cities'),
    ...cities.map(city => h(ComboboxItem, { value: city }, () => city)),
  ]
}

it('filters Combobox options by the typed query and commits a single selection', async () => {
  const value = ref<string | string[]>()
  mount(() => h(Combobox, {
    modelValue: value.value,
    'onUpdate:modelValue': next => { value.value = next },
  }, () => [
    h(ComboboxAnchor, () => [
      h(ComboboxInput, { 'aria-label': 'City' }),
      h(ComboboxCancel),
      h(ComboboxTrigger),
    ]),
    h(ComboboxContent, cityOptions),
  ]))

  const input = page.getByRole('combobox', { name: 'City' })
  await input.fill('zz')
  await expect.element(page.getByText('No matching cities')).toBeVisible()

  await page.getByRole('button', { name: 'Clear search' }).click()
  await expect.element(page.getByRole('option', { name: 'Oslo' })).toBeVisible()

  await input.fill('lis')
  const lisbon = page.getByRole('option', { name: 'Lisbon' })
  await expect.element(lisbon).toBeVisible()
  await expect.element(page.getByRole('option', { name: 'Oslo' })).not.toBeInTheDocument()

  await lisbon.click()
  expect(value.value).toBe('Lisbon')
  await expect.element(input).toHaveValue('Lisbon')
  await expect.element(input).toHaveAttribute('aria-expanded', 'false')
})

it('keeps multiple Combobox choices independent and closes on Escape', async () => {
  const value = ref<string | string[]>()
  mount(() => h(Combobox, {
    multiple: true,
    modelValue: value.value,
    'onUpdate:modelValue': next => { value.value = next },
  }, () => [
    h(ComboboxAnchor, { variant: 'filled' }, () => [
      h(ComboboxInput, { 'aria-label': 'Cities' }),
      h(ComboboxTrigger),
    ]),
    h(ComboboxContent, { layout: 'grouped', vibrant: true }, () => [
      h(ComboboxGroup, () => cities.slice(0, 2).map(city => h(ComboboxItem, { value: city }, () => city))),
      h(ComboboxGroup, () => h(ComboboxItem, { value: 'Oslo' }, () => 'Oslo')),
    ]),
  ]))

  const input = page.getByRole('combobox', { name: 'Cities' })
  const berlin = page.getByRole('option', { name: 'Berlin' })
  const oslo = page.getByRole('option', { name: 'Oslo' })
  await input.click()
  await userEvent.keyboard('{ArrowDown}')
  await expect.element(berlin).toBeVisible()

  await berlin.click()
  await oslo.click()
  expect(value.value).toEqual(['Berlin', 'Oslo'])
  await expect.element(oslo).toHaveAttribute('aria-selected', 'true')
  await expect.element(oslo.locator('[data-slot="combobox-item-indicator"]')).toBeVisible()
  await expect.element(oslo).toHaveStyle({
    backgroundColor: getComputedStyle(document.documentElement).getPropertyValue('--md-sys-color-tertiary').trim(),
  })

  await berlin.click()
  expect(value.value).toEqual(['Oslo'])
  await expect.element(berlin).toHaveAttribute('aria-selected', 'false')
  await userEvent.keyboard('{Escape}')
  await expect.element(page.getByRole('listbox')).not.toBeInTheDocument()
})
