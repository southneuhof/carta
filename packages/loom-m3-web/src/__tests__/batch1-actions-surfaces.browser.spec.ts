import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import core from '@southneuhof/loom-m3-core/styles/core.css?inline'
import web from '../styles.css?inline'
import { defineBadge, defineButton, defineButtonGroup, defineCard, defineFabMenu, defineListItem, defineSplitButton } from '../index.js'

defineBadge()
defineButton()
defineButtonGroup()
defineCard()
defineFabMenu()
defineListItem()
defineSplitButton()

const sheet = document.createElement('style')

beforeEach(() => {
  sheet.textContent = core + web
  document.head.append(sheet)
})

afterEach(() => {
  document.body.replaceChildren()
  sheet.remove()
})

function element<K extends keyof HTMLElementTagNameMap>(tag: K, parent: ParentNode = document) {
  const result = parent.querySelector(tag)
  if (!result) throw new Error(`Missing ${tag}`)
  return result
}

function corners(el: Element) {
  const css = getComputedStyle(el)
  return [css.borderTopLeftRadius, css.borderTopRightRadius, css.borderBottomRightRadius, css.borderBottomLeftRadius]
}

it('uses the same connected radii and inherited size for all positions in both markup styles', async () => {
  document.body.innerHTML = `
    <loom-button-group aria-label="Native" variant="connected" size="md">
      <loom-button-group-item value="a">One</loom-button-group-item>
      <loom-button-group-item value="b">Two</loom-button-group-item>
      <loom-button-group-item value="c">Three</loom-button-group-item>
    </loom-button-group>
    <loom-button-group role="group" aria-label="Astro" data-slot="button-group" data-selection="single" data-variant="connected" data-size="md">
      <button data-slot="button-group-item">Alpha</button>
      <button data-slot="button-group-item">Beta</button>
      <button data-slot="button-group-item">Gamma</button>
    </loom-button-group>
  `

  const native = page.getByRole('group', { name: 'Native' })
  const astro = page.getByRole('group', { name: 'Astro' })
  const nativeButtons = native.getByRole('button').elements()
  const astroButtons = astro.getByRole('button').elements()
  const horizontal = [
    ['28px', '8px', '8px', '28px'],
    ['8px', '8px', '8px', '8px'],
    ['8px', '28px', '28px', '8px'],
  ]
  expect(nativeButtons.map(corners)).toEqual(horizontal)
  expect(astroButtons.map(corners)).toEqual(horizontal)
  expect(nativeButtons.map(button => button.getBoundingClientRect().height)).toEqual([56, 56, 56])
  const [first, second] = nativeButtons.map(button => button.getBoundingClientRect())
  if (!first || !second) throw new Error('Missing group buttons')
  expect(second.left - first.right).toBe(2)

  element('loom-button-group').orientation = 'vertical'
  await expect.poll(() => nativeButtons.map(corners)).toEqual([
    ['28px', '28px', '8px', '8px'],
    ['8px', '8px', '8px', '8px'],
    ['8px', '8px', '28px', '28px'],
  ])
  await native.getByRole('button', { name: 'Two' }).click()
  await expect.poll(() => corners(native.getByRole('button', { name: 'Two' }).element())).toEqual(['28px', '28px', '28px', '28px'])
})

it('submits with the native control as the browser form submitter', async () => {
  document.body.innerHTML = '<form><loom-button type="submit" name="intent" value="save">Save</loom-button></form>'
  const form = element('form')
  const submit = vi.fn((event: SubmitEvent) => {
    event.preventDefault()
    return new FormData(form, event.submitter).get('intent')
  })
  form.addEventListener('submit', submit)
  const save = page.getByRole('button', { name: 'Save' })
  await save.click()
  expect(submit.mock.calls[0]?.[0].submitter).toBe(save.element())
  expect(submit).toHaveReturnedWith('save')
})

it('submits a form by ID from an external button', async () => {
  document.body.innerHTML = '<form id="order"></form><loom-button type="submit" form="order">Order</loom-button>'
  const form = element('form')
  const host = element('loom-button')
  const button = element('button', host)
  const submit = vi.fn((event: SubmitEvent) => {
    event.preventDefault()
    return new FormData(form, event.submitter).get('intent')
  })
  form.addEventListener('submit', submit)
  expect(button.form).toBe(form)

  host.form = undefined
  expect(button.form).toBeNull()
  host.form = 'order'
  host.name = 'intent'
  host.value = 'order'
  await page.getByRole('button', { name: 'Order' }).click()
  expect(submit.mock.calls[0]?.[0].submitter).toBe(button)
  expect(submit).toHaveReturnedWith('order')
})

it('renders the card surface, segmented rows, and badge with Core CSS', async () => {
  document.body.innerHTML = `
    <loom-card variant="outlined" interactive>
      <strong slot="header">Summary</strong>Card content
    </loom-card>
    <loom-list-item variant="segmented" lines="3">First row</loom-list-item>
    <loom-list-item variant="segmented" interactive selected>Second row</loom-list-item>
    <loom-badge count="0"></loom-badge><loom-badge dot></loom-badge>
  `
  const card = page.getByRole('button', { name: 'Summary Card content' })
  await expect.element(card).toBeVisible()
  expect(getComputedStyle(card.element())).toMatchObject({
    display: 'flex', flexDirection: 'column', borderTopWidth: '1px', borderTopStyle: 'solid',
  })
  const first = page.getByText('First row', { exact: true }).element().closest('[data-slot="list-item"]')
  if (!first) throw new Error('Missing first row')
  const second = page.getByRole('button', { name: 'Second row' }).element()
  expect(getComputedStyle(first).minHeight).toBe('88px')
  expect(corners(first)).toEqual(['16px', '16px', '4px', '4px'])
  expect(corners(second)).toEqual(['4px', '4px', '16px', '16px'])
  expect(getComputedStyle(second).marginBlockStart).toBe('2px')

  const [count, dot] = document.querySelectorAll('loom-badge')
  if (!count || !dot) throw new Error('Missing badges')
  expect(getComputedStyle(count).display).toBe('none')
  expect(dot.getBoundingClientRect()).toMatchObject({ width: 6, height: 6 })
  count.showZero = true
  expect(count.getBoundingClientRect()).toMatchObject({ width: 16, height: 16 })
})

it('opens a styled split menu, uses its keyboard selection, and restores focus on close', async () => {
  document.body.innerHTML = `
    <loom-split-button variant="outlined" size="lg" menu-layout="grouped" menu-vibrant>
      <button slot="primary">Send</button>
      <loom-split-button-menu-item slot="menu" disabled>Unavailable</loom-split-button-menu-item>
      <loom-split-button-menu-item slot="menu" text-value="draft">Save draft</loom-split-button-menu-item>
    </loom-split-button>
  `
  const split = element('loom-split-button')
  const action = vi.fn()
  const open = vi.fn()
  const select = vi.fn((event: Event) => event.preventDefault())
  split.addEventListener('action', action)
  split.addEventListener('openchange', open)
  split.addEventListener('select', select, { once: true })

  const primary = page.getByRole('button', { name: 'Send' })
  const trigger = page.getByRole('button', { name: 'More options' })
  expect(getComputedStyle(primary.element()).borderTopRightRadius).toBe('8px')
  expect(getComputedStyle(trigger.element()).borderTopLeftRadius).toBe('8px')
  expect(trigger.element().getBoundingClientRect().width).toBe(72)
  await primary.click()
  expect(action).toHaveBeenCalledOnce()
  await trigger.click()

  const menu = page.getByRole('menu', { includeHidden: true })
  await expect.element(menu).toBeVisible()
  await expect.element(trigger).toHaveAttribute('aria-expanded', 'true')
  expect(menu.element().getAttribute('data-surface')).toBe('grouped-vibrant')
  const draft = page.getByRole('menuitem', { name: 'Save draft' })
  await expect.element(draft).toBeVisible()
  expect(getComputedStyle(draft.element()).display).toBe('flex')
  expect(corners(draft.element())).toEqual(['4px', '4px', '12px', '12px'])
  await userEvent.keyboard('{End}')
  await expect.element(draft).toHaveFocus()
  await userEvent.keyboard('{Enter}')
  expect(select).toHaveBeenCalledOnce()
  await expect.element(menu).toBeVisible()
  await userEvent.keyboard('{Enter}')
  await expect.element(menu).not.toBeVisible()
  await expect.element(trigger).toHaveFocus()
  expect(open.mock.calls.map(([event]) => event.detail)).toEqual([{ open: true }, { open: false }])

  split.menuEnabled = false
  await expect.element(trigger).toBeDisabled()
  split.menuEnabled = true
  split.open = true
  await expect.element(menu).toBeVisible()

  split.remove()
  document.body.append(split)
  await expect.element(menu).toBeVisible()
  expect(draft.elements()).toHaveLength(1)
  await expect.element(trigger).toHaveAttribute('aria-expanded', 'true')
})

it('fits pre-rendered create-menu controls into the native FAB menu and closes on Escape or outside click', async () => {
  document.body.innerHTML = `
    <button type="button">Outside</button>
    <loom-fab-menu aria-label="Create" close-aria-label="Close create" color="tertiary">
      <loom-fab-menu-item>New project</loom-fab-menu-item>
      <button type="button" data-slot="fab-menu-item">Import</button>
    </loom-fab-menu>
  `
  const trigger = page.getByRole('button', { name: 'Create' })
  const close = page.getByRole('button', { name: 'Close create' })
  const group = page.getByRole('group', { name: 'Create' })
  const list = page.getByRole('group', { includeHidden: true })
  const project = group.getByRole('button', { name: 'New project' })

  expect(trigger.element().getBoundingClientRect()).toMatchObject({ width: 56, height: 56 })
  await expect.element(list).not.toBeVisible()
  await trigger.click()
  await expect.element(group).toBeVisible()
  expect(getComputedStyle(group.element()).position).toBe('absolute')
  expect(getComputedStyle(project.element()).borderTopLeftRadius).not.toBe('0px')
  await userEvent.keyboard('{Tab}')
  await expect.element(project).toHaveFocus()
  await userEvent.keyboard('{Escape}')
  await expect.element(list).not.toBeVisible()
  await expect.element(trigger).toHaveFocus()

  await trigger.click()
  await expect.element(close).toBeVisible()
  await page.getByRole('button', { name: 'Outside' }).click()
  await expect.element(list).not.toBeVisible()
})
