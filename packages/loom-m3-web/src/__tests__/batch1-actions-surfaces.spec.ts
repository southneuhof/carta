import { afterEach, expect, it, vi } from 'vitest'
import { installActionToggle } from '../action-toggle.js'
import { defineBadge } from '../components/badge.js'
import { defineButton } from '../components/button.js'
import { defineCard } from '../components/card.js'
import { defineDivider } from '../components/divider.js'
import { defineFab } from '../components/fab.js'
import { defineIconButton } from '../components/icon-button.js'
import { defineListItem } from '../components/list-item.js'
import { defineSkeleton } from '../components/skeleton.js'
import { defineButtonGroup } from '../button-group-selection.js'
import { defineFabMenu, installFabMenu } from '../fab-menu.js'

defineBadge()
defineButton()
defineButtonGroup()
defineCard()
defineDivider()
defineFab()
defineFabMenu()
defineIconButton()
defineListItem()
defineSkeleton()
installActionToggle()
installFabMenu()

afterEach(() => document.body.replaceChildren())

function element<K extends keyof HTMLElementTagNameMap>(tag: K, parent: ParentNode = document) {
  const found = parent.querySelector(tag)
  if (!found) throw new Error(`Missing ${tag}`)
  return found
}

function part<K extends keyof HTMLElementTagNameMap>(parent: ParentNode, tag: K, slot: string) {
  const found = [...parent.querySelectorAll(tag)].find(node => node.getAttribute('data-slot') === slot)
  if (!found) throw new Error(`Missing ${slot}`)
  return found
}

it('submits a form through its native button, reflects toggle state, and keeps the original slot on a tag change', () => {
  document.body.innerHTML = `
    <form>
      <loom-button type="submit" toggle variant="outlined">
        <i slot="leading">+</i>Save<i slot="trailing">›</i>
      </loom-button>
    </form>
  `
  const host = element('loom-button')
  const form = element('form')
  const button = element('button', host)
  const leading = element('i', button)
  const submit = vi.fn((event: Event) => event.preventDefault())
  const selection = vi.fn()
  form.addEventListener('submit', submit)
  form.addEventListener('selectedchange', selection)
  expect(button.dataset.variant).toBe('outlined')
  expect(leading.parentElement?.dataset.slot).toBe('button-icon')

  button.click()
  expect(submit).toHaveBeenCalledOnce()
  expect(button.getAttribute('aria-pressed')).toBe('true')
  expect(selection).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
    composed: true, detail: { selected: true },
  }))

  host.disabled = true
  host.click()
  expect(submit).toHaveBeenCalledOnce()
  host.href = '/saved'
  host.target = '_blank'
  host.rel = 'noreferrer'
  host.ariaLabel = 'Save changes'
  const link = element('a', host)
  expect(link.getAttribute('href')).toBeNull()
  expect(link.getAttribute('aria-disabled')).toBe('true')
  host.disabled = false
  expect(link.getAttribute('href')).toBe('/saved')
  expect(link.target).toBe('_blank')
  expect(link.rel).toBe('noreferrer')
  expect(link.getAttribute('aria-label')).toBe('Save changes')
  expect(element('i', link)).toBe(leading)
  expect(link.textContent).toContain('Save')

  host.remove()
  document.body.append(host)
  host.as = 'button'
  host.type = 'button'
  host.addEventListener('selectedchange', selection)
  host.click()
  expect(element('button', host).getAttribute('aria-pressed')).toBe('false')
  expect(selection).toHaveBeenCalledTimes(2)
  expect(host.querySelectorAll('button')).toHaveLength(1)
})

it('switches icon slots on selection and restores the original icon on a programmatic change', () => {
  document.body.innerHTML = `
    <loom-icon-button toggle width="wide" aria-label="Favorite">
      <i>Outline</i><i slot="selected">Filled</i>
    </loom-icon-button>
  `
  const host = element('loom-icon-button')
  const button = element('button', host)
  const [outline, filled] = button.querySelectorAll('span')
  expect(outline?.hidden).toBe(false)
  expect(filled?.hidden).toBe(true)
  host.click()
  expect(host.selected).toBe(true)
  expect(outline?.hidden).toBe(true)
  expect(filled?.hidden).toBe(false)
  host.selected = false
  expect(outline?.hidden).toBe(false)
  expect(filled?.hidden).toBe(true)
  expect(button.dataset.width).toBe('wide')
  expect(button.getAttribute('aria-label')).toBe('Favorite')
})

it('moves group focus with arrows, Home and End, skips disabled items, and publishes single selection', () => {
  document.body.innerHTML = `
    <loom-button-group size="lg" orientation="vertical" value="c">
      <loom-button-group-item value="a">A</loom-button-group-item>
      <loom-button-group-item value="b" disabled>B</loom-button-group-item>
      <loom-button-group-item value="c">C</loom-button-group-item>
    </loom-button-group>
  `
  const group = element('loom-button-group')
  const buttons = [...group.querySelectorAll('button')]
  const [first, disabled, last] = buttons
  const changed = vi.fn()
  group.addEventListener('valuechange', changed)
  expect(buttons.map(button => button.tabIndex)).toEqual([-1, -1, 0])

  last?.focus()
  last?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
  expect(document.activeElement).toBe(first)
  first?.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }))
  expect(document.activeElement).toBe(last)
  last?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }))
  expect(document.activeElement).toBe(first)
  expect(buttons.map(button => button.tabIndex)).toEqual([0, -1, -1])
  disabled?.click()
  expect(changed).not.toHaveBeenCalled()

  first?.click()
  expect(group.value).toBe('a')
  expect(first?.getAttribute('aria-pressed')).toBe('true')
  expect(last?.getAttribute('aria-pressed')).toBe('false')
  first?.click()
  expect(changed.mock.calls.map(([event]) => event.detail)).toEqual([{ value: 'a' }, { value: null }])

  group.disabled = true
  expect(buttons.every(button => button.disabled)).toBe(true)
  group.disabled = false
  group.type = 'none'
  expect(buttons.map(button => button.tabIndex)).toEqual([0, 0, 0])
  expect(first?.hasAttribute('aria-pressed')).toBe(false)
  expect(disabled?.disabled).toBe(true)
})

it('keeps the order of multiple selections through list attributes, item updates, and reconnection', () => {
  document.body.innerHTML = `
    <loom-button-group type="multiple" value="c, a">
      <loom-button-group-item value="a">A</loom-button-group-item>
      <loom-button-group-item value="b">B</loom-button-group-item>
      <loom-button-group-item value="c">C</loom-button-group-item>
    </loom-button-group>
  `
  const group = element('loom-button-group')
  const [first, middle] = group.querySelectorAll('loom-button-group-item')
  expect(group.value).toEqual(['c', 'a'])
  expect(first?.selected).toBe(true)
  if (!middle) throw new Error('Missing middle item')
  middle.selected = true
  expect(group.value).toEqual(['c', 'a', 'b'])
  group.value = ['b', 'a']
  group.remove()
  document.body.append(group)
  expect(group.value).toEqual(['b', 'a'])
  expect(group.querySelectorAll('button')).toHaveLength(3)
  middle.click()
  expect(group.value).toEqual(['a'])
})

it('keeps Astro group markup and its empty selection event contract', () => {
  document.body.innerHTML = `
    <fieldset data-loom-button-group>
      <loom-button-group role="group" data-slot="button-group" data-selection="single" data-value='["b"]'>
        <button type="button" data-slot="button-group-item" data-m3-action="button-group-item" value="a">A</button>
        <button type="button" data-slot="button-group-item" value="b">B</button>
      </loom-button-group>
    </fieldset>
  `
  const group = element('loom-button-group')
  const [first, second] = group.querySelectorAll('button')
  const changed = vi.fn()
  group.addEventListener('valuechange', changed)
  expect(group.value).toBe('b')
  expect(second?.tabIndex).toBe(0)
  second?.click()
  expect(changed).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
    detail: { value: undefined }, bubbles: true, composed: false,
  }))
  group.value = 'a'
  expect(first?.getAttribute('aria-pressed')).toBe('true')
  expect(first?.parentElement).toBe(group)
})

it('keeps card and list slots when switching from a passive surface to a native control', () => {
  document.body.innerHTML = `
    <loom-card><strong slot="header">Title</strong>Body<small slot="footer">Footer</small></loom-card>
    <loom-list-item lines="3" selected>
      <i slot="leading">•</i><b slot="overline">Category</b>Headline
      <small slot="supporting">Description</small><i slot="trailing">›</i>
    </loom-list-item>
  `
  const card = element('loom-card')
  const list = element('loom-list-item')
  const title = element('strong', card)
  expect(title.parentElement?.dataset.slot).toBe('card-header')
  expect(part(card, 'div', 'card-content').textContent).toBe('Body')
  expect(part(card, 'div', 'card-footer').textContent).toBe('Footer')
  card.interactive = true
  const button = element('button', card)
  card.focus()
  expect(document.activeElement).toBe(button)
  expect(element('strong', button)).toBe(title)
  card.href = '/details'
  expect(element('a', card).getAttribute('href')).toBe('/details')

  list.interactive = true
  list.lines = 2
  const row = element('button', list)
  expect(row.dataset.lines).toBe('2')
  expect(row.getAttribute('aria-pressed')).toBe('true')
  expect(part(row, 'span', 'list-item-body').textContent).toContain('Description')
  expect(part(row, 'span', 'list-item-headline').textContent?.trim()).toBe('Headline')
  list.disabled = true
  expect(row.disabled).toBe(true)
})

it('updates badge content, divider semantics, and skeleton shape through reflected properties', () => {
  document.body.innerHTML = `
    <loom-badge count="0"></loom-badge><loom-badge><b>New</b></loom-badge>
    <loom-divider orientation="vertical">Group</loom-divider><loom-skeleton></loom-skeleton>
  `
  const [count, content] = document.querySelectorAll('loom-badge')
  if (!count || !content) throw new Error('Missing badges')
  const original = element('b', content)
  expect(count.hidden).toBe(true)
  count.showZero = true
  expect(count.hidden).toBe(false)
  expect(count.textContent).toBe('0')
  count.max = 9
  count.count = 14
  expect(count.textContent).toBe('9+')
  content.dot = true
  expect(content.textContent).toBe('')
  expect(content.dataset.variant).toBe('small')
  content.dot = false
  expect(element('b', content)).toBe(original)

  const divider = element('loom-divider')
  expect(divider.getAttribute('role')).toBe('none')
  divider.decorative = false
  expect(divider.getAttribute('role')).toBe('separator')
  expect(divider.getAttribute('aria-orientation')).toBe('vertical')
  expect(divider.textContent).toBe('Group')
  const skeleton = element('loom-skeleton')
  skeleton.shape = 'full'
  expect(skeleton.dataset.shape).toBe('full')
  expect(skeleton.getAttribute('aria-hidden')).toBe('true')
})

it('renders a FAB icon and label and uses the native link on a reactive href change', () => {
  document.body.innerHTML = '<loom-fab extended color="secondary"><i slot="icon">+</i>Create</loom-fab>'
  const fab = element('loom-fab')
  const icon = part(fab, 'span', 'fab-icon')
  expect(icon.getAttribute('aria-hidden')).toBe('true')
  expect(part(fab, 'span', 'fab-label').textContent).toBe('Create')
  fab.href = '/new'
  fab.lowered = true
  const link = element('a', fab)
  expect(link.getAttribute('href')).toBe('/new')
  expect(link.hasAttribute('data-lowered')).toBe(true)
  expect(part(link, 'span', 'fab-icon')).toBe(icon)
})

it('keeps a declarative FAB menu open when item selection is canceled', () => {
  document.body.innerHTML = `
    <loom-fab-menu open close-aria-label="Close tools">
      <loom-fab-menu-item disabled>Unavailable</loom-fab-menu-item>
      <loom-fab-menu-item><i slot="icon">+</i>New</loom-fab-menu-item>
    </loom-fab-menu>
  `
  const host = element('loom-fab-menu')
  const trigger = part(host, 'button', 'fab-menu-trigger')
  const list = part(host, 'div', 'fab-menu-list')
  const [unavailable, item] = list.querySelectorAll('loom-fab-menu-item')
  const select = vi.fn((event: Event) => event.preventDefault())
  const change = vi.fn()
  host.addEventListener('select', select, { once: true })
  host.addEventListener('openchange', change)
  expect(trigger.getAttribute('aria-label')).toBe('Close tools')
  expect(document.getElementById(trigger.getAttribute('aria-controls') ?? '')).toBe(list)
  unavailable?.click()
  expect(select).not.toHaveBeenCalled()
  item?.click()
  expect(select).toHaveBeenCalledOnce()
  expect(host.open).toBe(true)
  item?.click()
  expect(change).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ detail: { open: false }, bubbles: true }))
  expect(list.hidden).toBe(true)
  expect(document.activeElement).toBe(trigger)
})

it('preserves pre-rendered Astro FAB menu controls and events', () => {
  document.body.innerHTML = `
    <loom-fab-menu data-slot="fab-menu" data-state="closed" data-color="tertiary" data-close-label="Close tools">
      <button data-slot="fab-menu-trigger" type="button" aria-controls="actions">Tools</button>
      <div data-slot="fab-menu-list" id="actions" aria-label="Tools" hidden>
        <button data-slot="fab-menu-item" type="button">Insert</button>
      </div>
    </loom-fab-menu>
  `
  const host = element('loom-fab-menu')
  const trigger = part(host, 'button', 'fab-menu-trigger')
  const item = part(host, 'button', 'fab-menu-item')
  const list = part(host, 'div', 'fab-menu-list')
  const change = vi.fn()
  const select = vi.fn()
  host.addEventListener('openchange', change)
  item.addEventListener('select', select)
  trigger.click()
  expect(list.hidden).toBe(false)
  expect(trigger.getAttribute('aria-label')).toBe('Close tools')
  item.click()
  expect(select).toHaveBeenCalledOnce()
  expect(list.hidden).toBe(true)
  expect(change.mock.calls.map(([event]) => [event.detail, event.bubbles])).toEqual([
    [{ value: true }, false], [{ value: false }, false],
  ])
  expect(host.children).toHaveLength(2)
})
