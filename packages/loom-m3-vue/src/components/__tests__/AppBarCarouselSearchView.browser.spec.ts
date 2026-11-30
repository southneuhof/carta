import { expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { h, ref } from 'vue'
import { AppBar } from '../app-bar'
import { Button } from '../button'
import { Carousel, CarouselItem } from '../carousel'
import { SearchView } from '../search-view'
import { mount } from './mount'

it.each([
  { variant: 'medium-flexible', fontSize: '24px', lineHeight: '32px' },
  { variant: 'large-flexible', fontSize: '32px', lineHeight: '40px' },
] as const)('collapses the $variant app bar and keeps its action at the top', async ({ variant, fontSize, lineHeight }) => {
  mount(() => h('section', { 'aria-label': 'Trail guide', style: 'height: 260px; overflow: auto' }, [
    h(AppBar, { variant, title: 'Trail guide', subtitle: 'Lake district' }, {
      navigation: () => h(Button, () => 'Back'),
    }),
    h('div', { style: 'height: 620px' }, 'Trail information'),
  ]))

  const scrollport = page.getByRole('region', { name: 'Trail guide' }).element()
  const action = page.getByRole('button', { name: 'Back' }).element()
  const title = page.getByText('Trail guide', { exact: true })
  const subtitle = page.getByText('Lake district')
  const bar = subtitle.element().closest('header')
  if (!bar) throw new Error('App bar is missing')
  const expandedHeight = bar.getBoundingClientRect().height
  const actionTop = action.getBoundingClientRect().top
  const background = getComputedStyle(bar).backgroundColor

  await expect.element(title).toHaveStyle({ fontSize, lineHeight, fontWeight: '400' })
  await expect.element(subtitle).toHaveStyle({ fontSize: '14px', lineHeight: '20px', fontWeight: '400' })

  scrollport.scrollTop = 160
  await expect.poll(() => bar.getBoundingClientRect().bottom - scrollport.getBoundingClientRect().top).toBeCloseTo(64)
  expect(expandedHeight).toBeGreaterThan(64)
  await expect.poll(() => action.getBoundingClientRect().top).toBeCloseTo(actionTop)
  await expect.poll(() => getComputedStyle(bar).backgroundColor).not.toBe(background)
  await expect.element(title).toHaveStyle({ fontSize: '22px', lineHeight: '28px' })

  scrollport.scrollTop = 0
  await expect.poll(() => action.getBoundingClientRect().top).toBeCloseTo(actionTop)
  await expect.poll(() => getComputedStyle(bar).backgroundColor).toBe(background)
  await expect.element(title).toHaveStyle({ fontSize, lineHeight })
})

it('centers a title between unequal navigation and action groups', () => {
  mount(() => h(AppBar, { variant: 'center-aligned', style: 'width: 360px', title: 'Trail guide' }, {
    navigation: () => h('button', 'Back'),
    actions: () => [h('button', 'Map'), h('button', 'Details')],
  }))

  const title = page.getByText('Trail guide').element()
  const range = document.createRange()
  range.selectNodeContents(title)
  const text = range.getBoundingClientRect()
  const bar = title.closest('header')?.getBoundingClientRect()
  if (!bar) throw new Error('App bar is missing')
  expect(text.left + text.width / 2).toBeCloseTo(bar.left + bar.width / 2, 0)
})

it.each([
  { dir: 'ltr', forward: '{ArrowRight}', previous: -1 },
  { dir: 'rtl', forward: '{ArrowLeft}', previous: 1 },
])('snaps to items and retains the end controls in $dir', async ({ dir, forward, previous }) => {
  mount(() => h(Carousel, { dir, layout: 'center-aligned-hero', ariaLabel: 'Trail photos', style: 'width: 360px' },
    () => ['Lake', 'Forest', 'Ridge', 'Meadow'].map(label => h(CarouselItem, { ariaLabel: label }, () => label)),
  ))

  const trackLocator = page.getByRole('group', { name: 'Trail photos' })
  const track = trackLocator.element()
  const previousButton = page.getByRole('button', { name: 'Previous item' })
  const nextButton = page.getByRole('button', { name: 'Next item' })
  function centerError(label: string) {
    const item = page.getByRole('group', { name: label }).element().getBoundingClientRect()
    const viewport = track.getBoundingClientRect()
    return Math.abs(item.left + item.width / 2 - viewport.left - viewport.width / 2)
  }

  await expect.element(previousButton).toHaveAttribute('aria-disabled', 'true')
  await userEvent.tab()
  await expect.element(trackLocator).toHaveFocus()
  await expect.poll(() => centerError('Lake')).toBeLessThan(2)
  await userEvent.keyboard(forward)
  await expect.poll(() => centerError('Forest')).toBeLessThan(2)

  track.scrollTo({ left: track.scrollLeft + previous * 30, behavior: 'instant' })
  await expect.poll(() => centerError('Forest')).toBeLessThan(2)

  await userEvent.keyboard('{End}')
  await expect.poll(() => centerError('Meadow')).toBeLessThan(2)
  await expect.element(nextButton).toHaveAttribute('aria-disabled', 'true')
  await userEvent.tab()
  await userEvent.tab()
  await expect.element(nextButton).toHaveFocus()
  await userEvent.keyboard('{Enter}')
  await expect.poll(() => centerError('Meadow')).toBeLessThan(2)

  await previousButton.click()
  await expect.poll(() => centerError('Ridge')).toBeLessThan(2)
})

it.each(['docked', 'full-screen'] as const)('focuses search and returns focus on both close paths in %s mode', async variant => {
  const query = ref('')
  const submitted = ref('')
  mount(() => h('div', [
    h(SearchView, {
      variant,
      ariaLabel: 'Find trails',
      modelValue: query.value,
      'onUpdate:modelValue': value => { query.value = value },
      onSubmit: value => { submitted.value = value },
    }, {
      trigger: () => h(Button, () => 'Open trail search'),
      default: ({ query }: { query: string }) => h('p', query ? `Results for ${query}` : 'Recent trails'),
    }),
    h('output', { 'aria-label': 'Submitted query' }, submitted.value),
  ]))

  const trigger = page.getByRole('button', { name: 'Open trail search' })
  await userEvent.tab()
  await expect.element(trigger).toHaveFocus()
  await userEvent.keyboard('{Enter}')
  const dialog = page.getByRole('dialog', { name: 'Find trails' })
  const input = dialog.getByRole('searchbox', { name: 'Find trails' })

  await expect.element(input).toHaveFocus()
  await userEvent.keyboard('Lak{Enter}')
  await expect.element(dialog.getByText('Results for Lak')).toBeVisible()
  expect(submitted.value).toBe('Lak')

  await userEvent.keyboard('{Escape}')
  await expect.element(dialog).not.toBeInTheDocument()
  await expect.element(trigger).toHaveFocus()

  await trigger.click()
  await expect.element(input).toHaveFocus()
  await expect.element(input).toHaveValue('Lak')
  await dialog.getByRole('button', { name: 'Clear search' }).click()
  await expect.element(dialog.getByText('Recent trails')).toBeVisible()
  await dialog.getByRole('button', { name: 'Close search' }).click()
  await expect.element(dialog).not.toBeInTheDocument()
  await expect.element(trigger).toHaveFocus()
})
