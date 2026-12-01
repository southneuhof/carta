import { afterEach, expect, it, vi } from 'vitest'
import { guardOutsidePress, isAllowedOutsideTarget, syncTriggerWidth } from '../index'

afterEach(() => {
  document.body.replaceChildren()
  vi.unstubAllGlobals()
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
