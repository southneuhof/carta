import { Chip, ChipGroup } from '@southneuhof/loom-m3'
import { expect, it, vi } from 'vitest'
import { page } from 'vitest/browser'
import { h, ref } from 'vue'
import { mount } from './mount'

it('uses one selected value in a single-select chip group and moves the filter check', async () => {
  const value = ref<string | string[] | undefined>('all')
  mount(() => h(ChipGroup, {
    selection: 'single',
    modelValue: value.value,
    'onUpdate:modelValue': next => { value.value = next },
    class: 'p-6',
  }, () => [
    h(Chip, { variant: 'filter', value: 'all' }, () => 'All'),
    h(Chip, { variant: 'filter', value: 'images' }, () => 'Images'),
  ]))

  const all = page.getByRole('button', { name: 'All' })
  const images = page.getByRole('button', { name: 'Images' })
  await expect.element(all.locator('[data-slot="chip-check"]')).toBeVisible()
  await expect.element(images).toHaveAttribute('aria-pressed', 'false')

  const { x, y, width, height } = images.element().getBoundingClientRect()
  expect(getComputedStyle(images.element(), '::after').height).toBe('48px')
  for (const offset of [-23, 23]) {
    expect(document.elementFromPoint(x + width / 2, y + height / 2 + offset)).toBe(images.element())
  }

  await images.click()
  expect(value.value).toBe('images')
  await expect.element(all).toHaveAttribute('aria-pressed', 'false')
  await expect.element(all.locator('[data-slot="chip-check"]')).not.toBeInTheDocument()
  await expect.element(images.locator('[data-slot="chip-check"]')).toBeVisible()
})

it('adds and removes individual values in a multiple-select chip group', async () => {
  const value = ref<string | string[] | undefined>(['local'])
  mount(() => h(ChipGroup, {
    selection: 'multiple',
    modelValue: value.value,
    'onUpdate:modelValue': next => { value.value = next },
  }, () => [
    h(Chip, { variant: 'filter', value: 'local' }, () => 'Local'),
    h(Chip, { variant: 'filter', value: 'sale' }, () => 'On sale'),
  ]))

  const local = page.getByRole('button', { name: 'Local' })
  const sale = page.getByRole('button', { name: 'On sale' })
  await sale.click()
  expect(value.value).toEqual(['local', 'sale'])
  await local.click()
  expect(value.value).toEqual(['sale'])
  await expect.element(local).toHaveAttribute('aria-pressed', 'false')
  await expect.element(sale).toHaveAttribute('aria-pressed', 'true')
})

it('emits remove from a separate button and leaves the input chip selected', async () => {
  const select = vi.fn()
  const remove = vi.fn()
  const selected = ref(true)
  mount(() => h(Chip, {
    variant: 'input',
    removable: true,
    selected: selected.value,
    'onUpdate:selected': next => { selected.value = next },
    onClick: select,
    onRemove: remove,
  }, () => 'Avery'))

  const chip = page.getByRole('button', { name: 'Avery' })
  await page.getByRole('button', { name: 'Remove' }).click()
  expect(remove).toHaveBeenCalledExactlyOnceWith(expect.any(MouseEvent))
  expect(select).not.toHaveBeenCalled()
  expect(selected.value).toBe(true)
  await expect.element(chip).toHaveAttribute('aria-pressed', 'true')
})
