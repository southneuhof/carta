import { Slider } from '../slider'
import { expect, it } from 'vitest'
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
  const slider = page.getByRole('group')
  const handle = slider.locator('[data-slot="slider-thumb"]')
  const indicator = slider.locator('[data-slot="slider-value-indicator"]')
  await expect.element(thumb).toHaveValue('4')
  await expect.element(indicator).not.toBeVisible()
  expect(document.querySelectorAll('[data-slot="slider-stop"]')).toHaveLength(6)
  await userEvent.tab()
  await expect.element(thumb).toHaveFocus()
  await expect.element(handle).toHaveStyle({ outlineStyle: 'solid', outlineWidth: '3px' })
  await userEvent.keyboard('{ArrowRight}')
  await expect.element(thumb).toHaveValue('6')
  await expect.element(indicator).toBeVisible()
  await expect.element(indicator).toHaveTextContent('6')
  expect(value.value).toEqual([6])
})

it('sets the nearest thumb from a vertical track press and keeps the range styling', async () => {
  const value = ref([1, 8])
  mount(() => h(Slider, {
    modelValue: value.value,
    'onUpdate:modelValue': next => { value.value = next },
    max: 10,
    orientation: 'vertical',
    ariaLabel: 'Temperature',
    class: ['h-36', 'h-40'],
  }))

  const lower = page.getByRole('slider', { name: 'Temperature 1' })
  const upper = page.getByRole('slider', { name: 'Temperature 2' })
  const slider = page.getByRole('group')
  const track = slider.locator('[data-slot="slider-track"]')
  const fill = slider.locator('[data-slot="slider-range"]')
  await expect.element(slider).toHaveStyle({ width: '48px', height: '160px' })
  await expect.element(track).toHaveStyle({ width: '16px' })
  await expect.element(upper).toHaveAttribute('aria-orientation', 'vertical')
  await track.click()
  await expect.element(lower).toHaveValue('1')
  await expect.element(upper).toHaveFocus()
  await expect.element(upper).toHaveValue('5')
  expect(fill.element().getBoundingClientRect().height).toBeCloseTo(64)
  expect(value.value).toEqual([1, 5])
})

it('fills from the midpoint to either side as the native slider crosses its center', async () => {
  const value = ref([-50])
  mount(() => h('div', { class: 'w-80' }, h(Slider, {
    modelValue: value.value,
    'onUpdate:modelValue': next => { value.value = next },
    min: -100,
    max: 100,
    step: 50,
    size: 'md',
    centered: true,
    ariaLabel: 'Balance',
  })))

  const thumb = page.getByRole('slider', { name: 'Balance' })
  const track = page.getByRole('group').locator('[data-slot="slider-track"]')
  const fill = track.locator('[data-slot="slider-range"]')
  const { left, width } = track.element().getBoundingClientRect()
  expect(fill.element().getBoundingClientRect().left).toBeCloseTo(left + width / 4)
  expect(fill.element().getBoundingClientRect().right).toBeCloseTo(left + width / 2)
  await userEvent.tab()
  await userEvent.keyboard('{ArrowRight}')
  await expect.element(thumb).toHaveValue('0')
  await expect.element(fill).toHaveStyle({ width: '0px' })
  await userEvent.keyboard('{ArrowRight}')
  await expect.element(thumb).toHaveValue('50')
  expect(fill.element().getBoundingClientRect().left).toBeCloseTo(left + width / 2)
  expect(fill.element().getBoundingClientRect().right).toBeCloseTo(left + width * 3 / 4)
})
