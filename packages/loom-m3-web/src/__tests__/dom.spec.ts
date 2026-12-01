import { afterEach, expect, it } from 'vitest'
import { installActionToggle } from '../action-toggle'
import { defineTextFieldCounter } from '../text-field-counter'
import { defineTimePicker } from '../time-picker'

afterEach(() => {
  document.body.replaceChildren()
})

it('toggles buttons only after installation and once per click in each document', () => {
  const iframe = document.createElement('iframe')
  document.body.append(iframe)
  const otherDocument = iframe.contentDocument
  if (!otherDocument) throw new Error('Missing iframe document')

  const button = document.createElement('button')
  button.dataset.slot = 'button'
  button.dataset.toggle = ''
  document.body.append(button)
  const otherButton = otherDocument.importNode(button)
  otherDocument.body.append(otherButton)

  button.click()
  expect(button.getAttribute('aria-pressed')).toBeNull()

  installActionToggle()
  installActionToggle()
  button.click()
  expect(button.getAttribute('aria-pressed')).toBe('true')
  button.click()
  expect(button.getAttribute('aria-pressed')).toBe('false')
  otherButton.click()
  expect(otherButton.getAttribute('aria-pressed')).toBeNull()

  installActionToggle(otherDocument)
  otherButton.click()
  expect(otherButton.getAttribute('aria-pressed')).toBe('true')
})

it('keeps the time picker in keyboard mode when a later reset listener cancels the form reset', async () => {
  defineTimePicker()
  const form = document.createElement('form')
  form.innerHTML = `
    <loom-time-picker data-time-mode="dial" data-hour-cycle="24">
      <div data-time-native><input type="time" value="08:30"></div>
      <div data-time-enhanced hidden>
        <div data-time-entry hidden>
          <input aria-label="Hour" form=""><input aria-label="Minute" form="">
        </div>
        <div data-time-visual hidden></div>
      </div>
      <p data-slot="time-picker-input-error" hidden></p>
      <button type="button" data-time-mode-toggle>Change mode</button>
    </loom-time-picker>
  `
  document.body.append(form)
  const entry = form.querySelector<HTMLElement>('[data-time-entry]')
  form.querySelector('button')?.click()
  expect(entry?.hidden).toBe(false)

  form.addEventListener('reset', event => event.preventDefault(), { once: true })
  form.reset()
  await new Promise(resolve => setTimeout(resolve, 0))
  expect(entry?.hidden).toBe(false)

  form.reset()
  await expect.poll(() => entry?.hidden).toBe(true)
})

it.each(['input', 'textarea'] as const)('counts a late %s and updates after typing and form reset', async tag => {
  defineTextFieldCounter()
  const form = document.createElement('form')
  const host = document.createElement('loom-text-field-counter')
  form.append(host)
  document.body.append(form)
  const field = document.createElement(tag)
  field.maxLength = 10
  field.defaultValue = 'Hi'
  const fieldContainer = document.createElement('div')
  host.append(fieldContainer)
  await Promise.resolve()
  fieldContainer.append(field)
  await Promise.resolve()
  const counter = document.createElement('span')
  counter.dataset.slot = 'text-field-counter'
  host.append(counter)
  await expect.poll(() => counter.textContent).toBe('2 / 10')

  field.value = 'Hello'
  field.dispatchEvent(new InputEvent('input', { bubbles: true, data: 'ello' }))
  expect(counter.textContent).toBe('5 / 10')

  form.reset()
  await expect.poll(() => counter.textContent).toBe('2 / 10')
})
