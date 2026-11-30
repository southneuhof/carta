import { afterEach, expect, it, vi } from 'vitest'
import { guardOutsidePress, isAllowedOutsideTarget, setMenuItemMotionPositions, syncTriggerWidth } from '../index'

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

function startOpacityTransition(element: HTMLElement) {
  element.dispatchEvent(Object.assign(new Event('transitionstart', { bubbles: true }), {
    propertyName: 'opacity',
    pseudoElement: '',
  }))
}

it('orders visible options from the reveal edge and from the opposite edge on dismissal', () => {
  document.body.innerHTML = `
    <div data-slot="menu-content" data-state="open" data-side="top">
      <div role="menuitem">First</div>
      <div role="menuitem" hidden>Hidden</div>
      <div role="menuitemcheckbox">Second</div>
      <div data-slot="menu-sub-content" role="menu" data-open data-side="bottom">
        <div role="menuitem">Nested</div>
        <div role="menuitemradio">Nested second</div>
      </div>
    </div>
    <div data-slot="select-content" data-open data-side="bottom">
      <div role="option">First option</div>
      <div role="option">Second option</div>
      <div role="option">Third option</div>
    </div>
    <div data-slot="popover-content" data-open></div>
  `
  const panels = document.querySelectorAll<HTMLElement>('[data-slot]')
  for (const panel of panels) panel.addEventListener('transitionstart', setMenuItemMotionPositions)
  const [menu, submenu, select, popover] = panels
  const positions = (panel: HTMLElement) => Array.from(panel.querySelectorAll<HTMLElement>('[role^="menuitem"], [role="option"]'), item =>
    item.style.getPropertyValue('--m3-menu-item-position'))

  startOpacityTransition(submenu)
  startOpacityTransition(menu)
  startOpacityTransition(select)
  startOpacityTransition(popover)
  expect(positions(menu)).toEqual(['0.5', '', '0', '0', '0.5'])
  expect(positions(select)).toEqual(['0', String(1 / 3), String(2 / 3)])

  menu.dataset.state = 'closed'
  select.setAttribute('data-ending-style', '')
  startOpacityTransition(menu)
  startOpacityTransition(select)
  expect(positions(menu)).toEqual(['0', '', '0.5', '0', '0.5'])
  expect(positions(select)).toEqual([String(2 / 3), String(1 / 3), '0'])
})
