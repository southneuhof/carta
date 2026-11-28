import { NavigationBar, NavigationBarItem, NavigationRail, NavigationRailItem, SearchBar, Toolbar } from '@southneuhof/loom-m3'
import { expect, it, vi } from 'vitest'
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
  await files.click()
  await expect.element(overview).not.toHaveAttribute('aria-current')
  await expect.element(files).toHaveAttribute('aria-current', 'page')
  await expect.element(pill).toHaveStyle({ width: '64px', height: '32px', borderRadius: '16px' })
  await expect.element(pill).not.toHaveStyle({ backgroundColor: 'rgba(0, 0, 0, 0)' })
})

it('updates the search model, submits with Enter, and clears the query', async () => {
  const query = ref('')
  const submit = vi.fn()
  const clear = vi.fn()
  const submitForm = vi.fn((event: Event) => event.preventDefault())
  mount(() => h('form', { class: 'w-96', onSubmit: submitForm }, [
    h(SearchBar, {
      class: 'w-72',
      modelValue: query.value,
      'onUpdate:modelValue': value => { query.value = value },
      'aria-label': 'Find files',
      onSubmit: submit,
      onClear: clear,
    }),
    h('button', { type: 'submit' }, 'Save'),
  ]))

  const search = page.getByRole('search')
  const input = search.getByRole('searchbox', { name: 'Find files' })
  const clearButton = search.getByRole('button', { name: 'Clear search' })
  await expect.element(search).toHaveStyle({ width: '288px', height: '56px', gap: '16px' })
  await expect.element(clearButton).not.toBeInTheDocument()
  await input.fill('Quarterly report')
  expect(query.value).toBe('Quarterly report')
  await userEvent.keyboard('{Enter}')
  expect(submit).toHaveBeenCalledExactlyOnceWith('Quarterly report')
  expect(submitForm).not.toHaveBeenCalled()
  await clearButton.click()
  expect(clear).toHaveBeenCalledTimes(1)
  expect(query.value).toBe('')
  await expect.element(input).toHaveValue('')
  await expect.element(input).toHaveFocus()
})

it('uses an external label and honors a keydown handler on the input', async () => {
  const submit = vi.fn()
  const keydown = vi.fn((event: KeyboardEvent) => {
    if (event.key === 'Enter') event.preventDefault()
  })
  mount(() => h('div', [
    h('label', { id: 'location-label', for: 'location-search' }, 'Location'),
    h(SearchBar, {
      id: 'location-search',
      role: 'combobox',
      'aria-labelledby': 'location-label',
      'aria-expanded': false,
      onKeydown: keydown,
      onSubmit: submit,
    }),
  ]))

  const input = page.getByRole('combobox', { name: 'Location' })
  await page.getByText('Location').click()
  await expect.element(input).toHaveFocus()
  await userEvent.keyboard('{Enter}')
  expect(keydown).toHaveBeenCalledTimes(1)
  expect(submit).not.toHaveBeenCalled()
})
