import { Checkbox } from '../checkbox'
import { RadioGroup, RadioGroupItem } from '../radio-group'
import { Switch } from '../switch'
import { expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { h, ref } from 'vue'
import { mount } from './mount'

function expectTouchTarget(element: Element) {
  const { x, y, width, height } = element.getBoundingClientRect()
  expect(getComputedStyle(element, '::after').height).toBe('48px')
  expect(getComputedStyle(element, '::after').width).toBe('48px')
  for (const offset of [-23, 23]) {
    expect(document.elementFromPoint(x + width / 2, y + height / 2 + offset)).toBe(element)
  }
}

it('updates a checkbox from its label and shows an externally set mixed state', async () => {
  const value = ref<boolean | 'indeterminate'>(false)
  mount(() => h('div', { class: 'grid justify-items-start gap-4 p-6' }, [
    h(Checkbox, {
      label: 'Select all',
      modelValue: value.value,
      'onUpdate:modelValue': next => { value.value = next },
    }),
    h('button', { onClick: () => { value.value = 'indeterminate' } }, 'Select some'),
  ]))

  const checkbox = page.getByRole('checkbox', { name: 'Select all' })
  const check = checkbox.locator('[data-slot="checkbox-check-stroke"]')
  const dash = checkbox.locator('[data-slot="checkbox-dash-stroke"]')
  await expect.element(checkbox).toHaveAttribute('aria-checked', 'false')
  expectTouchTarget(checkbox.element())

  await page.getByText('Select all', { exact: true }).click()
  await expect.element(checkbox).toHaveAttribute('aria-checked', 'true')
  await expect.element(check).toHaveStyle({ strokeDashoffset: '0px' })
  expect(value.value).toBe(true)

  await page.getByRole('button', { name: 'Select some' }).click()
  await expect.element(checkbox).toHaveAttribute('aria-checked', 'mixed')
  await expect.element(checkbox).toHaveAttribute('data-state', 'indeterminate')
  await expect.element(dash).toHaveStyle({ strokeDashoffset: '0px' })
  await expect.element(check).toHaveStyle({ strokeDashoffset: '1.2px' })
})

it('selects a radio by click and moves selection with ArrowDown', async () => {
  const value = ref<string>()
  mount(() => h('div', { class: 'p-6' }, [
    h(RadioGroup, {
      modelValue: value.value,
      'onUpdate:modelValue': next => { value.value = next },
      defaultValue: 'draft',
      'aria-label': 'Status',
    }, () => [
      h(RadioGroupItem, { value: 'draft', label: 'Draft' }),
      h(RadioGroupItem, { value: 'review', label: 'In review' }),
      h(RadioGroupItem, { value: 'published', label: 'Published' }),
    ]),
  ]))

  const draft = page.getByRole('radio', { name: 'Draft' })
  const review = page.getByRole('radio', { name: 'In review' })
  const published = page.getByRole('radio', { name: 'Published' })
  await expect.element(draft).toBeChecked()
  expectTouchTarget(review.element())

  await review.click()
  await expect.element(review).toBeChecked()
  expect(value.value).toBe('review')

  await userEvent.keyboard('{ArrowDown>}')
  try {
    await expect.element(published).toHaveFocus()
    await expect.element(published).toBeChecked()
  } finally {
    await userEvent.keyboard('{/ArrowDown}')
  }
  await expect.element(review).not.toBeChecked()
  await expect.element(published.locator('[data-slot="radio-group-indicator"]')).toHaveStyle({ scale: '1' })
  expect(value.value).toBe('published')
})

it('morphs the switch thumb during a real pointer press and changes its icon on release', async () => {
  mount(() => h('div', { class: 'flex gap-8 p-6' }, [
    h(Switch, { label: 'Silent mode' }),
    h(Switch, { label: 'Sync', showIcons: true }),
  ]))

  const plain = page.getByRole('switch', { name: 'Silent mode' })
  const sync = page.getByRole('switch', { name: 'Sync' })
  const thumb = sync.locator('[data-slot="switch-thumb-shape"]')
  const plainThumb = plain.locator('[data-slot="switch-thumb-shape"]')
  const shapeBounds = (shape: Element, control: Element) => {
    const bounds = shape.getBoundingClientRect()
    return {
      width: Math.round(bounds.width),
      height: Math.round(bounds.height),
      inset: Math.round(bounds.left - control.getBoundingClientRect().left),
    }
  }
  await expect.poll(() => shapeBounds(plainThumb.element(), plain.element())).toEqual({ width: 16, height: 16, inset: 8 })
  await expect.element(sync).toHaveAttribute('aria-checked', 'false')
  await expect.poll(() => shapeBounds(thumb.element(), sync.element())).toEqual({ width: 24, height: 24, inset: 4 })
  await expect.element(sync.locator('[data-slot="switch-close"]')).toBeVisible()

  const click = Promise.resolve(sync.click({ delay: 900 }))
  try {
    await expect.poll(() => shapeBounds(thumb.element(), sync.element()), { interval: 20 }).toEqual({ width: 28, height: 28, inset: 2 })
  } finally {
    await click
  }

  await expect.element(sync).toHaveAttribute('aria-checked', 'true')
  await expect.element(sync.locator('[data-slot="switch-check"]')).toBeVisible()
  await expect.poll(() => shapeBounds(thumb.element(), sync.element())).toEqual({ width: 24, height: 24, inset: 24 })
  await sync.click()
  await expect.element(sync).toHaveAttribute('aria-checked', 'false')
})

it('submits selected values and honors required, disabled, and horizontal radio controls', async () => {
  mount(() => h('form', { 'aria-label': 'Preferences' }, [
    h(Checkbox, { label: 'Accept terms', name: 'terms', value: 'yes', required: true, class: ['w-10', 'w-12'] }),
    h(RadioGroup, { name: 'mode', defaultValue: 'basic', required: true, orientation: 'horizontal', 'aria-label': 'Mode' }, () => [
      h(RadioGroupItem, { value: 'basic', label: 'Basic' }),
      h(RadioGroupItem, { value: 'unavailable', label: 'Unavailable', disabled: true }),
      h(RadioGroupItem, { value: 'advanced', label: 'Advanced' }),
    ]),
    h(Switch, { label: 'Sync', name: 'sync', value: 'enabled' }),
    h(Switch, { label: 'Archived', name: 'archived', modelValue: true, disabled: true }),
  ]))

  const form = page.getByRole('form', { name: 'Preferences' }).element()
  if (!(form instanceof HTMLFormElement)) throw new Error('Preferences must be a form.')
  const terms = page.getByRole('checkbox', { name: 'Accept terms' })
  const modes = page.getByRole('radiogroup', { name: 'Mode' })
  const basic = modes.getByRole('radio', { name: 'Basic' })
  const advanced = modes.getByRole('radio', { name: 'Advanced' })

  expect(form.checkValidity()).toBe(false)
  await expect.element(terms).toHaveStyle({ width: '48px' })
  await expect.element(modes).toHaveAttribute('aria-orientation', 'horizontal')
  await expect.element(modes).toHaveStyle({ flexDirection: 'row' })
  await page.getByText('Accept terms', { exact: true }).click()
  expect(form.checkValidity()).toBe(true)
  await basic.click()
  await userEvent.keyboard('{ArrowRight}')
  await expect.element(advanced).toHaveFocus()
  await expect.element(advanced).toBeChecked()
  await userEvent.keyboard('{Home}')
  await expect.element(basic).toHaveFocus()
  await expect.element(advanced).toBeChecked()
  await userEvent.keyboard('{End}')
  await expect.element(advanced).toHaveFocus()
  await userEvent.tab()
  await expect.element(page.getByRole('switch', { name: 'Sync' })).toHaveFocus()
  await userEvent.keyboard('{Enter}')
  expect(Object.fromEntries(new FormData(form))).toEqual({ terms: 'yes', mode: 'advanced', sync: 'enabled' })
})
