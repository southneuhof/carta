import { expect, it, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { h, nextTick, ref } from 'vue'
import { Button } from '../button'
import type { ButtonProps } from '../button'
import { mount } from './mount'

it('renders all five heights and extends small hit areas to 48 pixels', async () => {
  const sizes = [
    { size: 'xs', height: 32 },
    { size: 'sm', height: 40 },
    { size: 'md', height: 56 },
    { size: 'lg', height: 96 },
    { size: 'xl', height: 136 },
  ] satisfies { size: NonNullable<ButtonProps['size']>; height: number }[]

  mount(() => h('div', { class: 'grid justify-items-start gap-4 p-4' },
    sizes.map(({ size }) => h(Button, { size }, () => size))))

  for (const { size, height } of sizes) {
    const target = page.getByRole('button', { name: size, exact: true })
    await expect.element(target).toHaveStyle({ height: `${height}px` })

    if (height < 48) {
      const button = target.element()
      const { x, y, width, height: renderedHeight } = button.getBoundingClientRect()
      const centerX = x + width / 2
      const centerY = y + renderedHeight / 2
      expect(getComputedStyle(button, '::after').height).toBe('48px')
      for (const offset of [-23, 23]) {
        expect(document.elementFromPoint(centerX, centerY + offset)).toBe(button)
      }
    }
  }
})

it('updates the selected model and morphs between pill and square radii', async () => {
  const selected = ref(false)
  const click = vi.fn()
  mount(() => h(Button, {
    toggle: true,
    selected: selected.value,
    'onUpdate:selected': (value) => { selected.value = value },
    onClick: click,
  }, () => 'Pin'))

  const button = page.getByRole('button', { name: 'Pin' })
  await expect.element(button).toHaveAttribute('aria-pressed', 'false')
  await expect.element(button).toHaveStyle({ borderRadius: '20px' })
  const element = button.element()
  if (!(element instanceof HTMLButtonElement)) throw new Error('Expected a button')
  element.click()
  await nextTick()
  const morph = element.getAnimations().find(animation =>
    animation instanceof CSSTransition && animation.transitionProperty === 'border-top-left-radius',
  )
  if (!morph?.effect) throw new Error('Expected a corner transition')

  morph.pause()
  morph.currentTime = morph.effect.getComputedTiming().activeDuration / 5
  const radius = parseFloat(getComputedStyle(element).borderTopLeftRadius)
  expect(radius).toBeGreaterThan(12)
  expect(radius).toBeLessThan(20)
  morph.finish()

  await expect.element(button).toHaveAttribute('aria-pressed', 'true')
  await expect.element(button).toHaveAttribute('data-selected', 'true')
  await expect.element(button).toHaveStyle({ borderRadius: '12px' })
  expect(selected.value).toBe(true)
  expect(click).toHaveBeenCalledTimes(1)

  await button.click()
  await expect.element(button).toHaveAttribute('aria-pressed', 'false')
  await expect.element(button).toHaveAttribute('data-selected', 'false')
  await expect.element(button).toHaveStyle({ borderRadius: '20px' })
  expect(selected.value).toBe(false)
})

it('blocks activation of disabled native and slotted controls', async () => {
  const click = vi.fn()
  const update = vi.fn()
  const props = { toggle: true, disabled: true, onClick: click, 'onUpdate:selected': update }

  mount(() => h('div', [
    h(Button, props, () => 'Save'),
    h(Button, { ...props, asChild: true, type: 'reset' }, () => h('button', 'Reset')),
    h(Button, { ...props, asChild: true }, () => h('a', { href: '#details' }, 'Details')),
  ]))

  const button = page.getByRole('button', { name: 'Save' })
  const reset = page.getByRole('button', { name: 'Reset' })
  const link = page.getByRole('link', { name: 'Details' })
  await expect.element(button).toHaveAttribute('disabled')
  await expect.element(reset).toHaveAttribute('disabled')
  await expect.element(reset).toHaveAttribute('type', 'reset')
  await expect.element(link).toHaveAttribute('aria-disabled', 'true')
  await expect.element(link).toHaveAttribute('data-disabled', '')
  await expect.element(link).not.toHaveAttribute('disabled')
  await expect.element(link).not.toHaveAttribute('href')
  await userEvent.tab()
  await expect.element(link).toHaveFocus()

  for (const target of [button, reset, link]) {
    const event = new MouseEvent('click', { bubbles: true, cancelable: true })
    expect(target.element().dispatchEvent(event)).toBe(false)
    await expect.element(target).toHaveAttribute('aria-pressed', 'false')
  }
  expect(click).not.toHaveBeenCalled()
  expect(update).not.toHaveBeenCalled()
})

it('uses error colors for outlined toggle states and neutral colors when disabled', async () => {
  const disabled = ref(false)
  mount(() => h(Button, { tone: 'error', variant: 'outlined', toggle: true, disabled: disabled.value }, () => 'Delete'))

  const button = page.getByRole('button', { name: 'Delete' })
  await expect.element(button).toHaveAttribute('data-tone', 'error')
  await expect.element(button).toHaveStyle({ color: 'rgb(179, 38, 30)', borderTopColor: 'rgb(179, 38, 30)' })

  await button.click()
  await expect.element(button).toHaveStyle({ backgroundColor: 'rgb(179, 38, 30)', color: 'rgb(255, 255, 255)' })

  disabled.value = true
  await expect.element(button).toHaveStyle({ backgroundColor: 'rgba(0, 0, 0, 0)' })
})

it('adds the press ripple when a Vue Button is mounted', async () => {
  document.documentElement.removeAttribute('data-m3-ripple')
  mount(() => h(Button, null, () => 'Save'))
  expect(document.documentElement.hasAttribute('data-m3-ripple')).toBe(true)
  const button = page.getByRole('button', { name: 'Save' })

  await button.click()

  await expect.poll(() => button.element().querySelector('[data-slot="ripple"]')).toBeInstanceOf(HTMLSpanElement)
})
