import { afterEach, expect, it, vi } from 'vitest'
import { clearSearchInput, shouldPreventSearchTriggerLink } from '../dom/search-bar'

afterEach(() => document.body.replaceChildren())

it.each(['disabled', 'readOnly'] as const)('preserves the value and focus of a %s input', state => {
  const input = document.createElement('input')
  input.type = 'search'
  input.value = 'retained query'
  input[state] = true
  const button = document.createElement('button')
  const listener = vi.fn()
  input.addEventListener('input', listener)
  document.body.append(button, input)
  button.focus()

  expect(clearSearchInput(input)).toBe(false)
  expect(input.value).toBe('retained query')
  expect(document.activeElement).toBe(button)
  expect(listener).not.toHaveBeenCalled()
})

it('clears and focuses a search input before emitting a composed input event', () => {
  const host = document.createElement('div')
  const shadow = host.attachShadow({ mode: 'open' })
  const input = document.createElement('input')
  input.type = 'search'
  input.value = 'remove this query'
  shadow.append(input)
  document.body.append(host)
  const events: { type: string; value: string; focused: boolean; input: boolean }[] = []
  document.body.addEventListener('input', event => events.push({
    type: event.type,
    value: input.value,
    focused: shadow.activeElement === input,
    input: event instanceof InputEvent,
  }), { once: true })

  expect(clearSearchInput(input)).toBe(true)
  expect(events).toEqual([{ type: 'input', value: '', focused: true, input: true }])
})

it('intercepts only an unmodified primary click on a fallback link', () => {
  const trigger = document.createElement('div')
  trigger.innerHTML = '<a href="#results"><span>Open search</span></a><button>Search</button><a>Plain anchor</a>'
  document.body.append(trigger)
  const results: boolean[] = []
  trigger.addEventListener('click', event => {
    results.push(shouldPreventSearchTriggerLink(event))
    event.preventDefault()
  })
  const linkChild = trigger.querySelector('span')
  if (!linkChild) throw new Error('Expected a child of the fallback link')
  const press = (target: Element, options?: MouseEventInit) =>
    target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...options }))

  press(linkChild)
  for (const modifier of [{ altKey: true }, { ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { button: 1 }]) {
    press(linkChild, modifier)
  }
  for (const target of trigger.querySelectorAll('button, a:not([href])')) press(target)
  linkChild.addEventListener('click', event => event.preventDefault(), { once: true })
  press(linkChild)

  expect(results).toEqual([true, false, false, false, false, false, false, false, false])
})
