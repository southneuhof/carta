import { expect, it, onTestFinished } from 'vitest'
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

function carouselFrame(item: Element) {
  const frame = item.querySelector('[data-slot="carousel-item-frame"]')
  if (!frame) throw new Error('Carousel item frame is missing')
  return frame
}

it.each(['multi-browse', 'hero', 'center-aligned-hero'] as const)(
  'keeps existing frames in place until their new %s sizes are ready', async layout => {
    mount(() => h(Carousel, { layout, ariaLabel: 'Trail photos', style: 'width: 360px' },
      () => ['Lake', 'Forest', 'Ridge', 'Meadow'].map(label => h(CarouselItem, { ariaLabel: label }, () => label)),
    ))

    const trackLocator = page.getByRole('group', { name: 'Trail photos' })
    const track = trackLocator.element()
    if (!(track instanceof HTMLElement)) throw new Error('Carousel track is missing')
    await expect.element(page.getByRole('button', { name: 'Next item' })).toHaveAttribute('aria-disabled', 'false')

    const lake = carouselFrame(trackLocator.getByRole('group', { name: 'Lake' }).element())
    const before = lake.getBoundingClientRect()
    track.style.scrollSnapType = 'none'
    try {
      track.scrollTo({ left: 24, behavior: 'instant' })
      expect(track.scrollLeft).toBe(24)
      expect(lake.getBoundingClientRect().left).toBeCloseTo(before.left, 0)
      expect(lake.getBoundingClientRect().width).toBeCloseTo(before.width, 0)
      await expect.poll(() => lake.getBoundingClientRect().width).toBeLessThan(before.width - 1)
    } finally {
      track.style.removeProperty('scroll-snap-type')
    }
  },
)

it('resizes the same preview during a scroll and makes it the large item at the next stop', async () => {
  mount(() => h(Carousel, { ariaLabel: 'Trail photos', style: 'width: 360px' },
    () => ['Lake', 'Forest', 'Ridge', 'Meadow', 'Falls'].map(label => h(CarouselItem, { ariaLabel: label }, () => label)),
  ))

  const trackLocator = page.getByRole('group', { name: 'Trail photos' })
  const track = trackLocator.element()
  if (!(track instanceof HTMLElement)) throw new Error('Carousel track is missing')
  await expect.element(page.getByRole('button', { name: 'Previous item' })).toHaveAttribute('aria-disabled', 'true')

  const forest = trackLocator.getByRole('group', { name: 'Forest' }).element()
  const forestFrame = carouselFrame(forest)
  const [large, medium, small] = ['Lake', 'Forest', 'Ridge'].map(label =>
    carouselFrame(trackLocator.getByRole('group', { name: label }).element()).getBoundingClientRect(),
  )
  const viewport = track.getBoundingClientRect()
  expect(large.width).toBeGreaterThan(medium.width)
  expect(medium.width).toBeGreaterThan(small.width)
  expect(small.width).toBeGreaterThanOrEqual(40)
  expect(small.width).toBeLessThanOrEqual(56)
  for (const frame of [large, medium, small]) {
    expect(frame.left).toBeGreaterThanOrEqual(viewport.left)
    expect(frame.right).toBeLessThanOrEqual(viewport.right)
  }

  const visual = forest.querySelector('[data-slot="carousel-item-visual"]')
  if (!visual) throw new Error('Carousel visual is missing')
  function offset() {
    const image = visual.getBoundingClientRect()
    const frame = forestFrame.getBoundingClientRect()
    return image.left + image.width / 2 - frame.left - frame.width / 2
  }
  const restOffset = offset()
  track.style.scrollSnapType = 'none'
  try {
    track.scrollTo({ left: large.width / 2, behavior: 'instant' })
    await expect.poll(() => forestFrame.getBoundingClientRect().width).toBeGreaterThan(medium.width + 1)
    expect(forestFrame.getBoundingClientRect().width).toBeLessThan(large.width - 1)
    expect(Math.abs(offset() - restOffset)).toBeGreaterThan(1)
  } finally {
    track.style.removeProperty('scroll-snap-type')
  }

  await userEvent.tab()
  await expect.element(trackLocator).toHaveFocus()
  await userEvent.keyboard('{Home}{ArrowRight}')
  await expect.poll(() => forestFrame.getBoundingClientRect().width).toBeCloseTo(large.width, 0)
  await expect.poll(() => forestFrame.getBoundingClientRect().left).toBeCloseTo(large.left, 0)
})

it('advances to a new visible arrangement at every wide multi-browse stop', async () => {
  const { innerWidth, innerHeight } = window
  onTestFinished(() => page.viewport(innerWidth, innerHeight))
  await page.viewport(1024, 768)

  const labels = ['Lake', 'Forest', 'Ridge', 'Meadow', 'Falls', 'Summit']
  mount(() => h(Carousel, { ariaLabel: 'Trail photos', style: 'width: 800px' },
    () => labels.map(label => h(CarouselItem, { ariaLabel: label }, () => label)),
  ))

  const track = page.getByRole('group', { name: 'Trail photos' })
  const next = page.getByRole('button', { name: 'Next item' })
  await expect.element(next).toHaveAttribute('aria-disabled', 'false')
  await userEvent.tab()
  await expect.element(track).toHaveFocus()

  const frames = labels.map(label => carouselFrame(track.getByRole('group', { name: label }).element()))
  const bounds = track.element().getBoundingClientRect()
  function visibleFrames() {
    return frames.map(frame => {
      const { left, right } = frame.getBoundingClientRect()
      const start = Math.max(bounds.left, left)
      const end = Math.min(bounds.right, right)
      return end - start >= 1 ? [Math.round(start - bounds.left), Math.round(end - start)] : null
    })
  }

  const [first, second, third] = frames.map(frame => frame.getBoundingClientRect().width)
  expect(first).toBeCloseTo(second, 0)
  expect(second).toBeGreaterThan(third)
  const visited = [visibleFrames()]
  for (let step = 0; step < labels.length && next.element().getAttribute('aria-disabled') === 'false'; step++) {
    const previous = visibleFrames()
    await userEvent.keyboard('{ArrowRight}')
    await expect.poll(visibleFrames).not.toEqual(previous)
    const current = visibleFrames()
    expect(visited).not.toContainEqual(current)
    visited.push(current)
  }
  await expect.element(next).toHaveAttribute('aria-disabled', 'true')
})

it('activates a button on a visible carousel preview with a pointer click', async () => {
  const selection = ref('No trail selected')
  mount(() => h('div', [
    h(Carousel, { ariaLabel: 'Trail photos', style: 'width: 360px' },
      () => ['Lake', 'Forest', 'Ridge'].map(label => h(CarouselItem, { ariaLabel: label }, () =>
        label === 'Forest' ? h('button', {
          type: 'button',
          style: 'display: block; width: 100%; height: 100%',
          onClick: () => { selection.value = 'Forest selected' },
        }, 'Select forest') : label,
      )),
    ),
    h('output', { 'aria-label': 'Trail selection' }, selection.value),
  ]))

  const track = page.getByRole('group', { name: 'Trail photos' })
  await expect.element(page.getByRole('button', { name: 'Next item' })).toHaveAttribute('aria-disabled', 'false')
  const lake = carouselFrame(track.getByRole('group', { name: 'Lake' }).element()).getBoundingClientRect()
  const forest = carouselFrame(track.getByRole('group', { name: 'Forest' }).element()).getBoundingClientRect()
  const viewport = track.element().getBoundingClientRect()
  expect(forest.width).toBeLessThan(lake.width)
  expect(forest.left).toBeGreaterThan(lake.right)
  expect(forest.right).toBeLessThan(viewport.right)

  await track.getByRole('button', { name: 'Select forest' }).click()
  await expect.element(page.getByRole('status', { name: 'Trail selection' })).toHaveTextContent('Forest selected')
})

it.each([
  { dir: 'ltr', forward: '{ArrowRight}' },
  { dir: 'rtl', forward: '{ArrowLeft}' },
])('centers a hero between two previews and retains the end controls in $dir', async ({ dir, forward }) => {
  mount(() => h(Carousel, { dir, layout: 'center-aligned-hero', ariaLabel: 'Trail photos', style: 'width: 360px' },
    () => ['Lake', 'Forest', 'Ridge', 'Meadow'].map(label => h(CarouselItem, { ariaLabel: label }, () => label)),
  ))

  const trackLocator = page.getByRole('group', { name: 'Trail photos' })
  const track = trackLocator.element()
  const previousButton = page.getByRole('button', { name: 'Previous item' })
  const nextButton = page.getByRole('button', { name: 'Next item' })
  const bounds = (label: string) => carouselFrame(trackLocator.getByRole('group', { name: label }).element()).getBoundingClientRect()
  function centerError(label: string) {
    const item = bounds(label)
    const viewport = track.getBoundingClientRect()
    return Math.abs(item.left + item.width / 2 - viewport.left - viewport.width / 2)
  }
  function hasVisibleHero(label: string) {
    const item = bounds(label)
    const viewport = track.getBoundingClientRect()
    return item.width > viewport.width / 2 && item.left >= viewport.left && item.right <= viewport.right
  }

  await expect.element(previousButton).toHaveAttribute('aria-disabled', 'true')
  await userEvent.tab()
  await expect.element(trackLocator).toHaveFocus()
  await expect.poll(() => hasVisibleHero('Lake')).toBe(true)
  await userEvent.keyboard(forward)
  await expect.poll(() => centerError('Forest')).toBeLessThan(2)

  const hero = bounds('Forest')
  const viewport = track.getBoundingClientRect()
  const previews = [bounds('Lake'), bounds('Ridge')].sort((a, b) => a.left - b.left)
  for (const preview of previews) {
    expect(preview.width).toBeGreaterThanOrEqual(40)
    expect(preview.width).toBeLessThanOrEqual(56)
    expect(preview.left).toBeGreaterThanOrEqual(viewport.left)
    expect(preview.right).toBeLessThanOrEqual(viewport.right)
  }
  expect(previews[0].right).toBeLessThan(hero.left)
  expect(previews[1].left).toBeGreaterThan(hero.right)

  await userEvent.keyboard('{End}')
  await expect.poll(() => hasVisibleHero('Meadow')).toBe(true)
  await expect.element(nextButton).toHaveAttribute('aria-disabled', 'true')
  await userEvent.tab()
  await userEvent.tab()
  await expect.element(nextButton).toHaveFocus()
  await userEvent.keyboard('{Enter}')
  await expect.poll(() => hasVisibleHero('Meadow')).toBe(true)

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

it('uses the docked search field before, during, and after showing results', async () => {
  mount(() => h(SearchView, { ariaLabel: 'Find trails' }, {
    default: ({ query }: { query: string }) => h('p', query ? `Results for ${query}` : 'Recent trails'),
  }))

  const input = page.getByRole('searchbox', { name: 'Find trails' })
  const results = page.getByRole('dialog', { name: 'Find trails' })
  await userEvent.tab()
  await expect.element(input).toHaveFocus()
  await userEvent.keyboard('Lake')
  await expect.element(results.getByText('Results for Lake')).toBeVisible()
  await expect.element(results.getByRole('searchbox')).not.toBeInTheDocument()
  await page.getByRole('button', { name: 'Close search' }).click()
  await expect.element(results).not.toBeInTheDocument()
  await expect.element(input).toHaveFocus()
  await expect.element(input).toHaveValue('Lake')
})
