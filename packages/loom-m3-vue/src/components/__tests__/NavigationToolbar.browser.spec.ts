import { Button } from '../button'
import { Fab } from '../fab'
import { NavigationBar, NavigationBarItem } from '../navigation-bar'
import { NavigationRail, NavigationRailItem } from '../navigation-rail'
import { Toolbar, ToolbarButton } from '../toolbar'
import { expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { h, ref } from 'vue'
import { mount } from './mount'

it('renders a floating toolbar and gives the docked vibrant toolbar a full-width surface', async () => {
  mount(() => h('div', { class: 'w-80' }, [
    h(Toolbar, { 'aria-label': 'Editing' }, () => h('button', 'Copy')),
    h(Toolbar, { variant: 'docked', color: 'vibrant', 'aria-label': 'Review' }, () => h('button', 'Next')),
  ]))

  const floating = page.getByRole('toolbar', { name: 'Editing' })
  const docked = page.getByRole('toolbar', { name: 'Review' })
  await expect.element(floating).toHaveStyle({ display: 'inline-flex', borderRadius: '32px' })
  await expect.element(docked).toHaveStyle({ width: '320px', minHeight: '64px', borderTopWidth: '1px' })
  expect(getComputedStyle(docked.element()).backgroundColor).not.toBe(getComputedStyle(floating.element()).backgroundColor)
})

it('keeps the toolbar buttons in arrow order and reaches the FAB with Tab', async () => {
  mount(() => h(Toolbar, { 'aria-label': 'File actions' }, {
    default: () => [
      h(ToolbarButton, { asChild: true }, () => h(Button, () => 'Sort')),
      h(ToolbarButton, { asChild: true }, () => h(Button, () => 'Filter')),
    ],
    action: () => h(Fab, { ariaLabel: 'Add file' }),
  }))

  const toolbar = page.getByRole('toolbar', { name: 'File actions' })
  const fab = page.getByRole('button', { name: 'Add file' })
  await userEvent.tab()
  await expect.element(toolbar.getByRole('button', { name: 'Sort' })).toHaveFocus()
  await userEvent.keyboard('{ArrowRight}')
  await expect.element(toolbar.getByRole('button', { name: 'Filter' })).toHaveFocus()
  await userEvent.tab()
  await expect.element(fab).toHaveFocus()
})

it('expands the navigation rail from 96px to 240px and moves the active highlight to the row', async () => {
  const expanded = ref(false)
  mount(() => h(NavigationRail, { expanded: expanded.value, ariaLabel: 'Project rail' }, {
    header: () => h('button', { onClick: () => { expanded.value = !expanded.value } }, 'Toggle rail'),
    default: () => [
      h(NavigationRailItem, { active: true }, () => 'Overview'),
      h(NavigationRailItem, {}, () => 'Files'),
    ],
  }))

  const rail = page.getByRole('navigation', { name: 'Project rail' })
  const active = rail.getByRole('button', { name: 'Overview' })
  const indicator = active.locator('[data-slot="navigation-rail-item-indicator"]')
  await expect.element(rail).toHaveStyle({ width: '96px' })
  await expect.element(active).toHaveAttribute('aria-current', 'page')
  await expect.element(indicator).toHaveStyle({ width: '56px', height: '32px', borderRadius: '16px' })
  const highlight = getComputedStyle(indicator.element()).backgroundColor
  expect(highlight).not.toBe('rgba(0, 0, 0, 0)')

  await rail.getByRole('button', { name: 'Toggle rail' }).click()
  await expect.poll(() => getComputedStyle(rail.element()).width).toBe('240px')
  await expect.element(active).toHaveStyle({ height: '56px', borderRadius: '28px', backgroundColor: highlight })
  await expect.element(rail.getByRole('button', { name: 'Files' })).not.toHaveAttribute('aria-current')
})

it('contains focus in the expanded modal rail and returns it to the trigger on Escape', async () => {
  const expanded = ref(false)
  mount(() => h('div', [
    h(NavigationRail, {
      modal: true,
      expanded: expanded.value,
      'onUpdate:expanded': value => { expanded.value = value },
      ariaLabel: 'Project navigation',
    }, {
      trigger: () => h(Button, () => 'Open navigation'),
      default: () => [
        h(NavigationRailItem, { active: true }, () => 'Overview'),
        h(NavigationRailItem, {}, () => 'Files'),
      ],
    }),
    h('button', 'Outside the rail'),
  ]))

  const trigger = page.getByRole('button', { name: 'Open navigation' })
  const dialog = page.getByRole('dialog', { name: 'Project navigation' })
  await userEvent.tab()
  await expect.element(trigger).toHaveFocus()
  await userEvent.keyboard('{Enter}')
  await expect.element(dialog).toBeVisible()
  expect(expanded.value).toBe(true)
  const rail = dialog.getByRole('navigation', { name: 'Project navigation' })
  const overview = rail.getByRole('button', { name: 'Overview' })
  const files = rail.getByRole('button', { name: 'Files' })
  await expect.element(overview).toHaveFocus()
  await userEvent.tab({ shift: true })
  await expect.element(files).toHaveFocus()
  await userEvent.tab()
  await expect.element(overview).toHaveFocus()
  await userEvent.keyboard('{Escape}')
  await expect.element(dialog).not.toBeInTheDocument()
  await expect.element(trigger).toHaveFocus()
  expect(expanded.value).toBe(false)
})

it('changes only the adaptive navigation bar to horizontal items when the bar is wide enough', async () => {
  const width = ref(360)
  mount(() => h('div', { style: { width: `${width.value}px` } }, [
    h(NavigationBar, { itemLayout: 'horizontal-medium', ariaLabel: 'Adaptive' }, () =>
      h(NavigationBarItem, { active: true }, () => 'Files')),
    h(NavigationBar, { ariaLabel: 'Default' }, () =>
      h(NavigationBarItem, { active: true }, () => 'Files')),
  ]))

  const adaptive = page.getByRole('navigation', { name: 'Adaptive' }).getByRole('button', { name: 'Files' })
  const standard = page.getByRole('navigation', { name: 'Default' }).getByRole('button', { name: 'Files' })
  await expect.element(adaptive).toHaveStyle({ flexDirection: 'column' })
  width.value = 640
  await expect.element(adaptive).toHaveStyle({ flexDirection: 'row', backgroundColor: 'rgb(232, 222, 248)' })
  await expect.element(standard).toHaveStyle({ flexDirection: 'column' })
})

it('highlights only the active destination on the navigation bar', async () => {
  const active = ref('Overview')
  mount(() => h(NavigationBar, { ariaLabel: 'Project destinations' }, () => ['Overview', 'Files'].map(name =>
    h(NavigationBarItem, { active: active.value === name, onClick: () => { active.value = name } }, () => name),
  )))

  const bar = page.getByRole('navigation', { name: 'Project destinations' })
  const overview = bar.getByRole('button', { name: 'Overview' })
  const files = bar.getByRole('button', { name: 'Files' })
  const pill = files.locator('[data-slot="navigation-bar-item-indicator"]')
  await expect.element(overview).toHaveAttribute('aria-current', 'page')
  expect(getComputedStyle(pill.element()).backgroundColor).toBe('rgba(0, 0, 0, 0)')
  await files.click()
  await expect.element(overview).not.toHaveAttribute('aria-current')
  await expect.element(files).toHaveAttribute('aria-current', 'page')
  await expect.element(pill).toHaveStyle({ width: '64px', height: '32px', borderRadius: '16px' })
  expect(getComputedStyle(pill.element()).backgroundColor).toBe('rgb(232, 222, 248)')
})

it('puts destination semantics and classes on the slotted navigation link', async () => {
  const clicked = ref(false)
  mount(() => h(NavigationBar, {}, () =>
    h(NavigationBarItem, {
      asChild: true,
      active: true,
      class: 'rounded-lg',
      onClick: (event: MouseEvent) => {
        event.preventDefault()
        clicked.value = true
      },
    }, () => h('a', { href: '#files', class: 'underline' }, 'Files')),
  ))

  const link = page.getByRole('link', { name: 'Files' })
  await expect.element(link).toHaveAttribute('href', '#files')
  await expect.element(link).toHaveAttribute('aria-current', 'page')
  await expect.element(link).toHaveStyle({ borderRadius: '8px', textDecorationLine: 'underline' })
  await link.click()
  expect(clicked.value).toBe(true)
})

it.each([
  { name: 'rail', Navigation: NavigationRail, Item: NavigationRailItem },
  { name: 'bar', Navigation: NavigationBar, Item: NavigationBarItem },
])('keeps a disabled navigation $name link reachable without activating it', async ({ Navigation, Item }) => {
  const activations = ref(0)
  const activate = () => { activations.value++ }
  mount(() => h('div', { onClick: activate }, [
    h('button', 'Previous destination'),
    h(Navigation, () =>
      h(Item, { asChild: true, disabled: true, onClick: activate }, () =>
        h('a', { href: '#disabled-destination', onClick: activate }, 'Unavailable destination'),
      ),
    ),
    h('button', 'Next destination'),
  ]))

  const previous = page.getByRole('button', { name: 'Previous destination' })
  const link = page.getByRole('link', { name: 'Unavailable destination' })
  const next = page.getByRole('button', { name: 'Next destination' })
  await expect.element(link).toHaveStyle({ opacity: '0.38' })
  await expect.element(link).toHaveAttribute('aria-disabled', 'true')
  await userEvent.tab()
  await expect.element(previous).toHaveFocus()
  await userEvent.tab()
  expect(document.activeElement).toBe(link.element())
  await userEvent.keyboard('{Enter}')
  expect(window.location.hash).not.toBe('#disabled-destination')
  expect(activations.value).toBe(0)
  await link.click({ force: true })
  expect(window.location.hash).not.toBe('#disabled-destination')
  expect(activations.value).toBe(0)
  await userEvent.tab()
  await expect.element(next).toHaveFocus()
})
