import { expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { h } from 'vue'
import { Badge, Button, Card, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Divider, ListItem, Skeleton } from '@southneuhof/loom-m3'
import type { CardProps, ListItemProps, SkeletonProps } from '@southneuhof/loom-m3'
import { mount } from './mount'

it('keeps dialog content evenly inset and clears the close button on narrow panels', async () => {
  mount(() => h(Dialog, { defaultOpen: true }, () =>
    h(DialogContent, { showClose: true, style: { width: '280px' } }, () => [
      h(DialogHeader, () => [
        h(DialogTitle, () => 'Discard your unsaved changes before continuing?'),
        h(DialogDescription, () => 'Your changes will be lost.'),
      ]),
      h('p', 'Review your changes before leaving.'),
      h(DialogFooter, { 'data-testid': 'dialog-actions' }, () => h(Button, () => 'Discard changes')),
    ]),
  ))

  const dialog = page.getByRole('dialog')
  const title = dialog.getByRole('heading')
  const close = dialog.getByRole('button', { name: 'Close' })
  await expect.element(close).toBeVisible()
  expect(title.element().getBoundingClientRect().right).toBeLessThan(close.element().getBoundingClientRect().left)

  const panel = dialog.element().getBoundingClientRect()
  for (const content of [dialog.getByText('Review your changes before leaving.'), dialog.getByTestId('dialog-actions')]) {
    const bounds = content.element().getBoundingClientRect()
    expect(bounds.left - panel.left).toBeCloseTo(24)
    expect(panel.right - bounds.right).toBeCloseTo(24)
  }
})

it('applies the distinct card surfaces and exposes header and footer slots', async () => {
  const cards = [
    { variant: 'elevated', color: '#F7F2FA', borderWidth: '0px' },
    { variant: 'filled', color: '#E6E0E9', borderWidth: '0px' },
    { variant: 'outlined', color: '#FEF7FF', borderWidth: '1px' },
  ] satisfies { variant: NonNullable<CardProps['variant']>; color: string; borderWidth: string }[]

  mount(() => h('div', cards.map(({ variant }) => h(Card, { variant, 'data-testid': variant }, {
    header: () => `${variant} title`,
    default: () => 'Content',
    footer: () => 'Details',
  }))))

  for (const { variant, color, borderWidth } of cards) {
    const card = page.getByTestId(variant)
    await expect.element(card).toHaveStyle({ backgroundColor: color, borderWidth, borderRadius: '12px' })
    await expect.element(card.locator('[data-slot="card-header"]')).toHaveTextContent(`${variant} title`)
    await expect.element(card.locator('[data-slot="card-footer"]')).toHaveTextContent('Details')
    expect(getComputedStyle(card.element()).boxShadow !== 'none').toBe(variant === 'elevated')
  }
})

it('caps badge counts, hides zero by default, and renders an unlabeled dot', async () => {
  mount(() => h('div', [
    h(Badge, { count: 1000 }),
    h(Badge, { count: 0, 'data-testid': 'hidden-zero' }),
    h(Badge, { count: 0, showZero: true }),
    h(Badge, { count: 1000, dot: true, 'data-testid': 'dot' }),
  ]))

  await expect.element(page.getByText('999+', { exact: true })).toBeVisible()
  await expect.element(page.getByTestId('hidden-zero')).not.toBeInTheDocument()
  await expect.element(page.getByText('0', { exact: true })).toBeVisible()
  const dot = page.getByTestId('dot')
  await expect.element(dot).toHaveStyle({ width: '6px', height: '6px' })
  await expect.element(dot).toBeEmptyDOMElement()
})

it('renders dividers with the corresponding geometry and orientation semantics', async () => {
  mount(() => h('div', [
    h('div', { class: 'w-60' }, [h(Divider, { decorative: false, 'data-testid': 'horizontal' })]),
    h('div', { class: 'flex h-12' }, [
      h(Divider, { orientation: 'vertical', inset: 'start', decorative: false, 'data-testid': 'vertical' }),
    ]),
    h(Divider),
  ]))

  const horizontal = page.getByTestId('horizontal')
  const vertical = page.getByTestId('vertical')
  await expect.element(horizontal).toHaveRole('separator')
  await expect.element(horizontal).toHaveStyle({ width: '240px', height: '1px' })
  await expect.element(vertical).toHaveRole('separator')
  await expect.element(vertical).toHaveAttribute('aria-orientation', 'vertical')
  await expect.element(vertical).toHaveStyle({ width: '1px', height: '32px', marginTop: '16px' })
  expect(page.getByRole('separator').elements()).toHaveLength(2)
})

it('uses the specified minimum height for each list-item density', async () => {
  const sizes = [
    { lines: 1, minHeight: '56px' },
    { lines: 2, minHeight: '72px' },
    { lines: 3, minHeight: '88px' },
  ] satisfies { lines: NonNullable<ListItemProps['lines']>; minHeight: string }[]

  mount(() => h('ul', sizes.map(({ lines }) => h(ListItem, { as: 'li', lines }, {
    default: () => `${lines} lines`,
    supporting: lines >= 2 ? () => 'Supporting text' : undefined,
    overline: lines === 3 ? () => 'Overline' : undefined,
  }))))

  const items = page.getByRole('listitem')
  for (const [index, { minHeight }] of sizes.entries()) {
    await expect.element(items.nth(index)).toHaveStyle({ minHeight })
  }
  await expect.element(items.nth(2)).toHaveStyle({ alignItems: 'flex-start' })
})

it('uses each requested skeleton shape and hides placeholders from assistive technology', async () => {
  const shapes = [
    { shape: 'none', radius: '0px' }, { shape: 'xs', radius: '4px' }, { shape: 'sm', radius: '8px' },
    { shape: 'md', radius: '12px' }, { shape: 'lg', radius: '16px' }, { shape: 'xl', radius: '28px' },
    { shape: 'full', radius: '9999px' },
  ] satisfies { shape: NonNullable<SkeletonProps['shape']>; radius: string }[]

  mount(() => h('div', shapes.map(({ shape }) => h(Skeleton, { shape, class: 'h-6 w-24', 'data-testid': shape }))))

  for (const { shape, radius } of shapes) {
    const skeleton = page.getByTestId(shape)
    await expect.element(skeleton).toHaveStyle({ borderRadius: radius })
    await expect.element(skeleton).toHaveAttribute('aria-hidden', 'true')
  }
})
