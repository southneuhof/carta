import { afterEach, expect, it, vi } from 'vitest'
import { guardOutsidePress, isAllowedOutsideTarget, syncTriggerWidth } from '../index'
import '../dom/text-field-counter'
import '../dom/time-picker'

afterEach(() => {
  document.body.replaceChildren()
  vi.unstubAllGlobals()
})

it('keeps the time picker in keyboard mode when a later reset listener cancels the form reset', async () => {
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

it('cancels dismissal for a portal inside a shadow root and leaves other presses alone', () => {
  const host = document.createElement('div')
  document.body.append(host)
  const shadow = host.attachShadow({ mode: 'open' })
  shadow.innerHTML = '<div data-slot="select-content"><button>Choice</button></div>'
  const choice = shadow.querySelector('button')
  const decisions: boolean[] = []
  const canceled: string[] = []

  document.body.addEventListener('pointerdown', event => {
    for (const [name, open, reason] of [
      ['dismiss', false, 'outside-press'],
      ['escape', false, 'escape-key'],
      ['open', true, 'outside-press'],
    ] satisfies [string, boolean, string][]) {
      decisions.push(guardOutsidePress({
        open,
        reason,
        originalEvent: event,
        cancel: () => canceled.push(name),
      }))
    }
  }, { once: true })

  choice?.dispatchEvent(new Event('pointerdown', { bubbles: true, composed: true }))

  expect(decisions).toEqual([true, false, false])
  expect(canceled).toEqual(['dismiss'])
  expect(isAllowedOutsideTarget(choice?.firstChild ?? null)).toBe(true)
  expect(isAllowedOutsideTarget(choice ?? null, ['.different-portal'])).toBe(false)
  expect(isAllowedOutsideTarget(window)).toBe(false)

  const outside = document.createElement('button')
  document.body.append(outside)
  const event = new Event('pointerdown')
  outside.dispatchEvent(event)
  expect(guardOutsidePress({ reason: 'outside-press', originalEvent: event, cancel: () => canceled.push('outside') })).toBe(false)
  expect(canceled).toEqual(['dismiss'])

  outside.className = 'custom-popup'
  expect(guardOutsidePress({ reason: 'outside-press', originalEvent: event }, ['.custom-popup'])).toBe(true)
})

it('synchronizes fractional trigger width and restores the previous value after cleanup', () => {
  const trigger = document.createElement('button')
  const panel = document.createElement('div')
  const property = '--m3-trigger-width'
  panel.style.setProperty(property, '80px', 'important')
  const rect = trigger.getBoundingClientRect()
  const width = vi.spyOn(trigger, 'getBoundingClientRect')
  width.mockReturnValue({ ...rect, width: 172.5 })
  let resize: (() => void) | undefined

  vi.stubGlobal('ResizeObserver', class {
    constructor(update: () => void) {
      resize = update
    }

    observe() {}

    disconnect() {
      resize = undefined
    }
  })

  const stop = syncTriggerWidth(trigger, panel)
  expect(panel.style.getPropertyValue(property)).toBe('172.5px')
  width.mockReturnValue({ ...rect, width: 224 })
  resize?.()
  expect(panel.style.getPropertyValue(property)).toBe('224px')

  stop()
  width.mockReturnValue({ ...rect, width: 320 })
  resize?.()
  expect(panel.style.getPropertyValue(property)).toBe('80px')
  expect(panel.style.getPropertyPriority(property)).toBe('important')

  vi.stubGlobal('ResizeObserver', undefined)
  const stopWithoutObserver = syncTriggerWidth(trigger, panel)
  expect(panel.style.getPropertyValue(property)).toBe('320px')
  stopWithoutObserver()
  expect(panel.style.getPropertyValue(property)).toBe('80px')
})
