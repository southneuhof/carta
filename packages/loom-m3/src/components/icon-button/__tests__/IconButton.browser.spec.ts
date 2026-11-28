import { expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { h } from 'vue'
import { IconButton } from '@southneuhof/loom-m3'
import type { IconButtonProps } from '@southneuhof/loom-m3'
import { mount } from '../../__tests__/mount'

it('renders the narrow, default, and wide widths for small and medium buttons', async () => {
  const cases = [
    { size: 'sm', width: 'narrow', pixels: 32 },
    { size: 'sm', width: 'default', pixels: 40 },
    { size: 'sm', width: 'wide', pixels: 52 },
    { size: 'md', width: 'narrow', pixels: 48 },
    { size: 'md', width: 'default', pixels: 56 },
    { size: 'md', width: 'wide', pixels: 72 },
  ] satisfies { size: IconButtonProps['size']; width: IconButtonProps['width']; pixels: number }[]

  mount(() => h('div', { class: 'flex gap-4' }, cases.map(({ size, width }) =>
    h(IconButton, { size, width, ariaLabel: `${size} ${width}` }, () => h('svg')))))

  for (const { size, width, pixels } of cases) {
    const button = page.getByRole('button', { name: `${size} ${width}` })
    await expect.element(button).toHaveStyle({ width: `${pixels}px` })
  }
})

it('swaps icons and inverts a square toggle to a pill', async () => {
  mount(() => h(IconButton, { toggle: true, shape: 'square', ariaLabel: 'Favorite' }, {
    default: () => h('svg', { 'data-testid': 'outline-star' }),
    selected: () => h('svg', { 'data-testid': 'filled-star' }),
  }))

  const button = page.getByRole('button', { name: 'Favorite' })
  await expect.element(button).toHaveStyle({ borderRadius: '12px' })
  await expect.element(page.getByTestId('outline-star')).toBeVisible()

  await button.click()
  await expect.element(button).toHaveAttribute('aria-pressed', 'true')
  await expect.element(button).toHaveStyle({ borderRadius: '20px' })
  await expect.element(page.getByTestId('filled-star')).toBeVisible()
  await expect.element(page.getByTestId('outline-star')).not.toBeInTheDocument()

  await button.click()
  await expect.element(button).toHaveAttribute('aria-pressed', 'false')
  await expect.element(page.getByTestId('outline-star')).toBeVisible()
  await expect.element(page.getByTestId('filled-star')).not.toBeInTheDocument()
})

it('uses the error foreground for both states of a standard icon toggle', async () => {
  mount(() => h(IconButton, { tone: 'error', toggle: true, ariaLabel: 'Flag' }, () => h('svg')))

  const button = page.getByRole('button', { name: 'Flag' })
  await expect.element(button).toHaveAttribute('data-tone', 'error')
  await expect.element(button).toHaveStyle({ color: 'rgb(179, 38, 30)', backgroundColor: 'rgba(0, 0, 0, 0)' })

  await button.click()
  await expect.element(button).toHaveAttribute('aria-pressed', 'true')
  await expect.element(button).toHaveStyle({ color: 'rgb(179, 38, 30)', backgroundColor: 'rgba(0, 0, 0, 0)' })
})
