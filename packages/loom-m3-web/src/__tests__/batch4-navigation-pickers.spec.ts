import { afterEach, expect, it, vi } from 'vitest'
import { defineDatePicker } from '../date-picker.js'
import { defineNavigationRail } from '../components/navigation-rail.js'
import { defineTimePicker } from '../time-picker.js'

defineDatePicker()
defineNavigationRail()
defineTimePicker()

afterEach(() => document.body.replaceChildren())

function element<K extends keyof HTMLElementTagNameMap>(tag: K) {
  const result = document.querySelector(tag)
  if (!result) throw new Error(`Missing ${tag}`)
  return result
}

it('moves the rail badge beside the label as the rail expands and keeps the slot node', () => {
  document.body.innerHTML = `
    <loom-navigation-rail>
      <button slot="header" data-rail-toggle>Toggle navigation</button>
      <loom-navigation-rail-item active href="/inbox">
        <span slot="icon">Outline</span><span slot="active-icon">Filled</span>
        Inbox <span slot="badge">4</span>
      </loom-navigation-rail-item>
    </loom-navigation-rail>`
  const rail = element('loom-navigation-rail')
  const toggle = element('button')
  const link = element('a')
  const badge = link.querySelector('[slot="badge"]')
  const expanded = vi.fn()
  rail.addEventListener('expandedchange', expanded)
  expect(link.getAttribute('aria-current')).toBe('page')
  expect(link.textContent).toContain('Filled')
  expect(badge?.parentElement?.dataset.slot).toBe('navigation-rail-item-icon-badge')
  toggle.click()
  expect(toggle.getAttribute('aria-expanded')).toBe('true')
  expect(badge?.parentElement?.parentElement).toBe(link)
  expect(expanded.mock.calls[0]?.[0].detail).toEqual({ expanded: true })
  toggle.click()
  expect(badge?.parentElement?.dataset.slot).toBe('navigation-rail-item-icon-badge')
})

it('submits edited docked dates through the native field and retains the date when the mode changes', () => {
  document.body.innerHTML = `
    <form><loom-date-picker mode="docked" label="Start date" name="start" value="2026-05-10" min-value="2026-05-08"></loom-date-picker></form>`
  const picker = element('loom-date-picker')
  const entry = picker.querySelector<HTMLInputElement>('[data-date-entry] input')
  if (!entry) throw new Error('Missing date entry')
  const changes = vi.fn()
  picker.addEventListener('valuechange', changes)
  entry.value = '2026-05-07'
  entry.dispatchEvent(new Event('input', { bubbles: true }))
  expect(entry.validity.valid).toBe(false)
  expect(new FormData(element('form')).get('start')).toBe('2026-05-10')
  entry.value = '2026-05-12'
  entry.dispatchEvent(new Event('input', { bubbles: true }))
  expect(changes.mock.calls.map(([event]) => event.detail)).toEqual([{ value: '2026-05-12' }])
  picker.mode = 'inline'
  expect(new FormData(element('form')).get('start')).toBe('2026-05-12')
})

it('keeps the Astro date field and updates its display in place', async () => {
  const template = document.createElement('template')
  template.innerHTML = `
    <loom-date-picker data-mode="inline" data-placeholder="Pick a date" lang="en-US">
      <div data-date-native data-date-committed><input type="date" data-date-input name="legacyDate" value="2026-05-10"></div>
      <div data-date-enhanced data-date-popup>
        <span data-slot="date-picker-value"></span>
        <ui-calendar mode="single"></ui-calendar>
      </div>
    </loom-date-picker>`
  const input = template.content.querySelector('input')
  if (!input) throw new Error('Missing pre-rendered date')
  document.body.append(template.content)
  const picker = element('loom-date-picker')
  await expect.poll(() => picker.hasAttribute('data-ready')).toBe(true)
  expect(picker.querySelector('input')).toBe(input)
  input.value = '2026-05-18'
  input.dispatchEvent(new Event('change', { bubbles: true }))
  expect(picker.querySelector('[data-slot="date-picker-value"]')?.textContent).toBe('2026-05-18')
})

it('retains a submitted time while keyboard entry contains an invalid minute', () => {
  document.body.innerHTML = `<form><loom-time-picker name="meeting" mode="input" value="09:30" hour-cycle="24"></loom-time-picker></form>`
  const picker = element('loom-time-picker')
  const minute = picker.querySelector<HTMLInputElement>('[data-time-entry] input[aria-label="Minute"]')
  if (!minute) throw new Error('Missing minute entry')
  minute.value = '72'
  minute.dispatchEvent(new Event('input', { bubbles: true }))
  expect(picker.querySelector('[role="status"]')?.textContent).toContain('0 to 59')
  expect(new FormData(element('form')).get('meeting')).toBe('09:30')
  expect(element('form').checkValidity()).toBe(false)
  minute.value = '45'
  minute.dispatchEvent(new Event('input', { bubbles: true }))
  expect(element('form').checkValidity()).toBe(true)
  expect(new FormData(element('form')).get('meeting')).toBe('09:45')
})
