type RippleHost = readonly [family: string, surface: string, bounds: 'bounded' | 'unbounded']

export const rippleHosts: Readonly<Record<string, RippleHost>> = {
  'accordion-trigger': ['accordion', 'self', 'bounded'],
  'button': ['button', 'self', 'bounded'],
  'icon-button': ['icon-button', 'self', 'bounded'],
  'button-group-item': ['button-group', 'self', 'bounded'],
  'card': ['card', 'self', 'bounded'],
  'checkbox': ['checkbox', 'self', 'unbounded'],
  'chip': ['chip', 'self', 'bounded'],
  'chip-remove': ['chip', 'self', 'bounded'],
  'combobox-item': ['combobox', 'self', 'bounded'],
  'combobox-trigger': ['combobox', 'self', 'bounded'],
  'combobox-cancel': ['combobox', 'self', 'bounded'],
  'context-menu-item': ['context-menu', 'self', 'bounded'],
  'context-menu-checkbox-item': ['context-menu', 'self', 'bounded'],
  'context-menu-radio-item': ['context-menu', 'self', 'bounded'],
  'context-menu-sub-trigger': ['context-menu', 'self', 'bounded'],
  'date-picker-cell': ['date-picker', 'self', 'bounded'],
  'date-picker-trigger': ['date-picker', 'self', 'bounded'],
  'date-picker-prev': ['date-picker', 'self', 'bounded'],
  'date-picker-next': ['date-picker', 'self', 'bounded'],
  'date-picker-year-toggle': ['date-picker', 'self', 'bounded'],
  'date-picker-month-toggle': ['date-picker', 'self', 'bounded'],
  'date-picker-option': ['date-picker', 'self', 'bounded'],
  'date-picker-cancel': ['date-picker', 'self', 'bounded'],
  'date-picker-confirm': ['date-picker', 'self', 'bounded'],
  'dialog-close': ['dialog', 'self', 'bounded'],
  'fab': ['fab', 'self', 'bounded'],
  'fab-menu-trigger': ['fab-menu', 'self', 'bounded'],
  'fab-menu-item': ['fab-menu', 'self', 'bounded'],
  'list-item': ['list-item', 'self', 'bounded'],
  'menu-item': ['menu', 'self', 'bounded'],
  'menu-checkbox-item': ['menu', 'self', 'bounded'],
  'menu-radio-item': ['menu', 'self', 'bounded'],
  'menu-sub-trigger': ['menu', 'self', 'bounded'],
  'navigation-bar-item': ['navigation-bar', 'navigation-bar-item-indicator', 'bounded'],
  'navigation-rail-item': ['navigation-rail', 'navigation-rail-item-indicator', 'bounded'],
  'radio-group-item': ['radio-group', 'self', 'unbounded'],
  'radio': ['radio-group', 'self', 'unbounded'],
  'search-bar-clear': ['search-bar', 'self', 'bounded'],
  'search-view-trigger': ['search-view', 'self', 'bounded'],
  'search-view-close': ['search-view', 'self', 'bounded'],
  'select-item': ['select', 'self', 'bounded'],
  'sheet-close': ['sheet', 'self', 'bounded'],
  'slider-thumb': ['slider', 'self', 'unbounded'],
  'snackbar-action': ['snackbar', 'self', 'bounded'],
  'snackbar-close': ['snackbar', 'self', 'bounded'],
  'split-button-leading': ['split-button', 'self', 'bounded'],
  'split-button-trailing': ['split-button', 'self', 'bounded'],
  'split-button-menu-item': ['split-button', 'self', 'bounded'],
  'switch': ['switch', 'switch-thumb', 'unbounded'],
  'tabs-trigger': ['tabs', 'self', 'bounded'],
  'tabs-tab': ['tabs', 'self', 'bounded'],
  'time-picker-period': ['time-picker', 'self', 'bounded'],
  'time-picker-mode-toggle': ['time-picker', 'self', 'bounded'],
  'time-picker-hour': ['time-picker', 'self', 'bounded'],
  'time-picker-minute': ['time-picker', 'self', 'bounded'],
  'toolbar-button': ['toolbar', 'self', 'bounded'],
}

type Target = { host: Element; surface: Element; bounds: RippleHost[2] }
type PointerPress = { target: Target; event: PointerEvent }
type VisibleRipple = { span: HTMLSpanElement; started: number }
type PressState =
  | { state: 'inactive' }
  | { state: 'touch-delay'; press: PointerPress; timer: number }
  | { state: 'holding' | 'waiting-for-click'; press: PointerPress; ripple: VisibleRipple }

const installed = new WeakSet<Document>()
const hostSelector = Object.keys(rippleHosts).map(slot => `[data-slot="${slot}"]`).join(',')
const disabledSelector = '[disabled], :disabled, [aria-disabled="true"], [data-disabled]:not([data-disabled="false"])'
const expandedRail = '[data-slot="navigation-rail-item"][data-expanded]:not([data-expanded="false"]), [data-slot="navigation-rail"][data-expanded]:not([data-expanded="false"]) [data-slot="navigation-rail-item"]'
const touchDelay = 150
const growDuration = 450
const minimumPress = 225
const fadeDuration = 375
const easing = 'cubic-bezier(0.2, 0, 0, 1)'
const pressedOpacity = 0.1

function findTarget(element: Element | undefined): Target | undefined {
  const host = element?.closest(hostSelector)
  if (!host || host.closest(disabledSelector) || host.matches('[data-ripple="off"]')) return
  if (host.matches(':is([data-slot="card"], [data-slot="list-item"]):not(button, a[href], [data-interactive]:not([data-interactive="false"]))')) return

  const slot = host.getAttribute('data-slot') ?? ''
  const entry = rippleHosts[slot]
  if (!entry) return
  const [, surfaceSlot, bounds] = entry
  const horizontalBarItem = slot === 'navigation-bar-item' && host.ownerDocument.defaultView
    ?.getComputedStyle(host).getPropertyValue('--m3-navigation-bar-ripple-self').trim() === '1'
  const surface = surfaceSlot === 'self' || host.matches(expandedRail) || horizontalBarItem
    ? host
    : host.querySelector(`[data-slot="${surfaceSlot}"]`)
  if (surface) return { host, surface, bounds }
}

function startRipple(target: Target, point?: PointerEvent): VisibleRipple | undefined {
  const { surface, bounds } = target
  const doc = surface.ownerDocument
  const view = doc.defaultView
  const span = doc.createElement('span')
  if (!view || !surface.isConnected || typeof span.animate !== 'function') return

  span.setAttribute('data-slot', 'ripple')
  span.setAttribute('aria-hidden', 'true')
  if (bounds === 'unbounded') span.setAttribute('data-unbounded', '')
  surface.append(span)

  const { width, height, left, top } = span.getBoundingClientRect()
  if (view.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    span.style.backgroundColor = 'var(--md-state-layer-color, currentColor)'
  } else {
    const zoom = span.currentCSSZoom ?? 1
    const maxDimension = Math.max(width, height) / zoom
    const initialSize = Math.max(1, Math.floor(maxDimension * 0.2))
    const radius = Math.hypot(width, height) / zoom + 10
    const softEdge = Math.max(75, maxDimension * 0.35)
    const finalSize = radius + softEdge
    const centerX = width / (2 * zoom)
    const centerY = height / (2 * zoom)
    const x = point ? (point.clientX - left) / zoom : centerX
    const y = point ? (point.clientY - top) / zoom : centerY

    span.style.setProperty('--m3-ripple-solid', `${100 * radius / finalSize}%`)
    span.animate({
      backgroundSize: [`${initialSize}px ${initialSize}px`, `${finalSize}px ${finalSize}px`],
      backgroundPosition: [
        `${x - initialSize / 2}px ${y - initialSize / 2}px`,
        `${centerX - finalSize / 2}px ${centerY - finalSize / 2}px`,
      ],
    }, { duration: growDuration, easing, fill: 'both' })
  }

  return { span, started: view.performance.now() }
}

function fadeRipple(view: Window, { span, started }: VisibleRipple) {
  const delay = Math.max(0, minimumPress - (view.performance.now() - started))
  span.animate({ opacity: [pressedOpacity, 0] }, { delay, duration: fadeDuration, fill: 'forwards' })
    .onfinish = () => span.remove()
}

export function installRipple(doc: Document): void {
  if (!doc?.defaultView) return
  const view = doc.defaultView
  const root = doc.documentElement
  if (!root.hasAttribute('data-m3-ripple')) root.setAttribute('data-m3-ripple', '')
  if (installed.has(doc)) return
  installed.add(doc)

  let current: PressState = { state: 'inactive' }

  function finish() {
    if (current.state === 'touch-delay') view.clearTimeout(current.timer)
    if (current.state === 'holding' || current.state === 'waiting-for-click') fadeRipple(view, current.ripple)
    current = { state: 'inactive' }
  }

  function show(press: PointerPress, state: 'holding' | 'waiting-for-click') {
    const ripple = startRipple(press.target, press.event)
    current = ripple ? { state, press, ripple } : { state: 'inactive' }
  }

  function eventTarget(event: Event) {
    return event.target instanceof view.Element ? findTarget(event.target) : undefined
  }

  doc.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return
    const target = eventTarget(event)
    if (!target) return
    finish()

    const press = { target, event }
    if (event.pointerType !== 'touch') {
      show(press, 'waiting-for-click')
      return
    }
    const timer = view.setTimeout(() => {
      if (current.state === 'touch-delay' && current.press === press) show(press, 'holding')
    }, touchDelay)
    current = { state: 'touch-delay', press, timer }
  }, { capture: true, passive: true })

  doc.addEventListener('pointerup', event => {
    if (current.state === 'inactive' || current.press.event.pointerId !== event.pointerId) return
    if (current.state === 'touch-delay') {
      const { press, timer } = current
      view.clearTimeout(timer)
      if (press.target.host.contains(doc.elementFromPoint(event.clientX, event.clientY))) show(press, 'waiting-for-click')
      else finish()
    } else {
      current = { ...current, state: 'waiting-for-click' }
    }
    const released = current
    view.setTimeout(() => {
      if (current === released) finish()
    }, 0)
  }, { capture: true, passive: true })

  doc.addEventListener('click', event => {
    const target = eventTarget(event)
    if (!target) return
    if (current.state !== 'inactive' && current.press.target.host === target.host) {
      if (current.state === 'waiting-for-click') finish()
      return
    }
    if (event.detail !== 0) return
    const ripple = startRipple(target)
    if (ripple) fadeRipple(view, ripple)
  }, true)

  doc.addEventListener('pointercancel', event => {
    if (current.state !== 'inactive' && current.press.event.pointerId === event.pointerId) finish()
  }, { capture: true, passive: true })
  doc.addEventListener('scroll', () => {
    if (current.state !== 'inactive' && current.press.event.pointerType === 'touch') finish()
  }, { capture: true, passive: true })
  doc.addEventListener('contextmenu', finish, true)
}
