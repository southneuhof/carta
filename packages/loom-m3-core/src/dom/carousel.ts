import type { CarouselLayout } from '../types.js'
import { carouselSpan, measureCarouselKeylines, type CarouselKeylines } from './carousel-keylines.js'

type ScrollStrategy =
  | { kind: 'keylines'; measure: (width: number, count: number) => CarouselKeylines }
  | { kind: 'free' }
  | { kind: 'vertical' }

const strategies: Record<CarouselLayout, ScrollStrategy> = {
  'multi-browse': { kind: 'keylines', measure: (width, count) => measureCarouselKeylines('multi-browse', width, count) },
  uncontained: { kind: 'free' },
  'uncontained-multi-aspect': { kind: 'free' },
  hero: { kind: 'keylines', measure: (width, count) => measureCarouselKeylines('hero', width, count) },
  'center-aligned-hero': { kind: 'keylines', measure: (width, count) => measureCarouselKeylines('center-aligned-hero', width, count) },
  'full-screen': { kind: 'vertical' },
}

interface CarouselItem {
  element: HTMLElement
  frame: HTMLElement | null
}

interface ScrollGeometry {
  strategy: ScrollStrategy
  direction: number
  end: number
  stops: number[]
  keylines: CarouselKeylines | null
}

interface PointerDrag {
  id: number
  origin: number
  position: number
  active: boolean
}

const frameProperties = [
  '--m3-carousel-frame-offset',
  '--m3-carousel-frame-scale',
  '--m3-carousel-frame-inverse',
  '--m3-carousel-media-offset',
  '--m3-carousel-label-opacity',
]
const trackProperties = [
  '--m3-carousel-cell-size',
  '--m3-carousel-frame-size',
  '--m3-carousel-viewport-size',
  '--m3-carousel-scroll-content-size',
]

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function nearestStop(stops: number[], position: number) {
  return stops.reduce((nearest, stop, index) => {
    return Math.abs(stop - position) < Math.abs((stops[nearest] ?? 0) - position) ? index : nearest
  }, 0)
}

export function bindCarouselNavigation(root: HTMLElement): () => void {
  const viewport = root.querySelector<HTMLElement>(':scope > [data-slot="carousel-track"]')
  const content = viewport?.querySelector<HTMLElement>(':scope > [data-slot="carousel-scroll-content"]')
  const visibleStage = content?.querySelector<HTMLElement>(':scope > [data-slot="carousel-stage"]')
  const window = root.ownerDocument.defaultView
  if (!viewport || !content || !visibleStage || !window) return () => {}
  const track = viewport
  const scrollContent = content
  const stage = visibleStage
  const view = window

  const snapStops = root.ownerDocument.createElement('div')
  snapStops.dataset.slot = 'carousel-snap-stops'
  snapStops.setAttribute('aria-hidden', 'true')
  const previous = root.querySelector<HTMLElement>(':scope > [data-slot="carousel-controls"] > [data-carousel-prev]')
  const next = root.querySelector<HTMLElement>(':scope > [data-slot="carousel-controls"] > [data-carousel-next]')
  const reducedMotion = view.matchMedia('(prefers-reduced-motion: reduce)')
  const listeners = new AbortController()
  const { signal } = listeners
  const observedItems = new Set<HTMLElement>()
  let paintedFrames = new Set<HTMLElement>()
  let items: CarouselItem[] = []
  let geometry: ScrollGeometry = { strategy: strategies['multi-browse'], direction: 1, end: 0, stops: [], keylines: null }
  let animationFrame = 0
  let lastRenderedPosition = 0
  let drag: PointerDrag | undefined
  let clickTimeout = 0

  function position() {
    const offset = geometry.strategy.kind === 'vertical' ? track.scrollTop : geometry.direction * track.scrollLeft
    return clamp(offset, 0, geometry.end)
  }

  function scrollTo(target: number, behavior: ScrollBehavior) {
    if (geometry.strategy.kind === 'vertical') track.scrollTo({ top: target, behavior })
    else track.scrollTo({ left: target * geometry.direction, behavior })
  }

  function clearFrame(frame: HTMLElement) {
    for (const property of frameProperties) frame.style.removeProperty(property)
    frame.removeAttribute('data-carousel-label-visible')
  }

  function setSnapStopCount(count: number) {
    while (snapStops.childElementCount < count) snapStops.append(root.ownerDocument.createElement('div'))
    while (snapStops.childElementCount > count) snapStops.lastElementChild?.remove()
  }

  function render() {
    const { keylines, direction } = geometry
    if (keylines && track.clientWidth !== keylines.width) return
    const offset = position()
    lastRenderedPosition = offset
    const atStart = String(offset <= 1)
    const atEnd = String(geometry.end - offset <= 1)
    if (previous?.getAttribute('aria-disabled') !== atStart) previous?.setAttribute('aria-disabled', atStart)
    if (next?.getAttribute('aria-disabled') !== atEnd) next?.setAttribute('aria-disabled', atEnd)

    if (!keylines) return
    const step = offset / keylines.cellWidth
    const lower = keylines.states[Math.floor(step)]
    const upper = keylines.states[Math.ceil(step)]
    if (!lower || !upper) return
    const progress = step - Math.floor(step)
    const first = Math.min(lower.first, upper.first)
    const last = Math.max(lower.first + lower.spans.length, upper.first + upper.spans.length)
    const currentFrames = new Set<HTMLElement>()
    for (let index = first; index < last; index++) {
      const frame = items[index]?.frame
      if (!frame) continue
      const from = carouselSpan(lower, index, keylines.width)
      const to = carouselSpan(upper, index, keylines.width)
      const start = from.start + (to.start - from.start) * progress
      const width = from.width + (to.width - from.width) * progress
      const scale = width / keylines.frameWidth
      const bias = reducedMotion.matches ? 0.5 : clamp((start + width / 2) / keylines.width, 0.35, 0.65)
      const mediaOffset = (width - keylines.frameWidth) * bias
      const labelOpacity = clamp((width - 104) / 48, 0, 1)
      frame.style.setProperty('--m3-carousel-frame-offset', `${direction * start}px`)
      frame.style.setProperty('--m3-carousel-frame-scale', String(scale))
      frame.style.setProperty('--m3-carousel-frame-inverse', String(scale > 0 ? 1 / scale : 1))
      frame.style.setProperty('--m3-carousel-media-offset', `${direction * mediaOffset}px`)
      frame.style.setProperty('--m3-carousel-label-opacity', String(labelOpacity))
      frame.toggleAttribute('data-carousel-label-visible', labelOpacity > 0)
      currentFrames.add(frame)
    }
    for (const frame of paintedFrames) {
      if (!currentFrames.has(frame)) clearFrame(frame)
    }
    paintedFrames = currentFrames
  }

  function queueRender() {
    if (animationFrame) return
    animationFrame = view.requestAnimationFrame(() => {
      animationFrame = 0
      render()
    })
  }

  function refresh() {
    const strategy = Object.entries(strategies).find(([layout]) => layout === root.dataset.layout)?.[1]
      ?? strategies['multi-browse']
    const oldIndex = nearestStop(geometry.stops, lastRenderedPosition)
    const focus = root.ownerDocument.activeElement?.closest('[data-slot="carousel-item"]')
    const oldItem = items.find(({ element }) => element === focus)?.element ?? items[oldIndex]?.element
    const oldCellWidth = geometry.keylines?.cellWidth
    const oldStopCount = geometry.stops.length
    const changedLayout = geometry.strategy !== strategy
    const direction = strategy.kind !== 'vertical' && view.getComputedStyle(track).direction === 'rtl' ? -1 : 1
    const changedDirection = direction !== geometry.direction
    root.toggleAttribute('data-carousel-rtl', direction === -1)
    items = Array.from(stage.querySelectorAll<HTMLElement>(':scope > [data-slot="carousel-item"]'), element => ({
      element,
      frame: element.querySelector<HTMLElement>(':scope > [data-slot="carousel-item-frame"]'),
    }))
    for (const item of observedItems) {
      if (item.parentElement === stage) continue
      resize.unobserve(item)
      observedItems.delete(item)
    }
    for (const { element } of items) {
      if (observedItems.has(element)) continue
      resize.observe(element)
      observedItems.add(element)
    }

    const keylines = strategy.kind === 'keylines' && track.clientWidth > 0 && items.length
      ? strategy.measure(track.clientWidth, items.length) : null
    if (keylines) {
      const { width, cellWidth, frameWidth, states } = keylines
      const end = (states.length - 1) * cellWidth
      setSnapStopCount(states.length)
      if (!snapStops.parentElement) scrollContent.prepend(snapStops)
      track.setAttribute('data-carousel-keylines', '')
      track.style.setProperty('--m3-carousel-cell-size', `${cellWidth}px`)
      track.style.setProperty('--m3-carousel-frame-size', `${frameWidth}px`)
      track.style.setProperty('--m3-carousel-viewport-size', `${width}px`)
      track.style.setProperty('--m3-carousel-scroll-content-size', `${width + end}px`)
      const stops = states.map((_, index) => index * cellWidth)
      geometry = { strategy, direction, end, stops, keylines }
    } else {
      snapStops.remove()
      track.removeAttribute('data-carousel-keylines')
      for (const property of trackProperties) track.style.removeProperty(property)
      for (const frame of paintedFrames) clearFrame(frame)
      paintedFrames.clear()
      const vertical = strategy.kind === 'vertical'
      const end = Math.max(0, vertical ? track.scrollHeight - track.clientHeight : track.scrollWidth - track.clientWidth)
      const offset = vertical ? track.scrollTop : direction * track.scrollLeft
      const bounds = track.getBoundingClientRect()
      const padding = vertical ? 0 : parseFloat(view.getComputedStyle(track).scrollPaddingInlineStart) || 0
      const stops = items.map(({ element }) => {
        const item = element.getBoundingClientRect()
        const distance = vertical ? item.top - bounds.top : direction === 1 ? item.left - bounds.left : bounds.right - item.right
        return clamp(offset + distance - padding, 0, end)
      })
      geometry = { strategy, direction, end, stops, keylines: null }
    }

    const index = oldItem ? items.findIndex(({ element }) => element === oldItem) : -1
    const changedStops = oldCellWidth !== keylines?.cellWidth || oldStopCount !== geometry.stops.length
    if (oldItem && (changedLayout || changedDirection || changedStops || (index >= 0 && index !== oldIndex))) {
      const stop = geometry.stops[Math.min(index >= 0 ? index : oldIndex, geometry.stops.length - 1)]
      scrollTo(stop ?? 0, 'instant')
    }
    render()
  }

  function move(step: 'previous' | 'next' | 'start' | 'end', behavior: ScrollBehavior) {
    const offset = position()
    const { stops, end } = geometry
    const target = step === 'previous' ? stops[stops.findIndex(stop => stop >= offset - 1) - 1] ?? 0
      : step === 'next' ? stops.find(stop => stop > offset + 1) ?? end
      : step === 'start' ? 0 : end
    if (Math.abs(target - offset) > 1) scrollTo(target, behavior)
  }

  function onKeydown(event: KeyboardEvent) {
    if (event.target !== track || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    const vertical = geometry.strategy.kind === 'vertical'
    const step = event.key === 'Home' ? 'start'
      : event.key === 'End' ? 'end'
      : vertical && event.key === 'ArrowUp' ? 'previous'
      : vertical && event.key === 'ArrowDown' ? 'next'
      : !vertical && event.key === 'ArrowLeft' ? geometry.direction === -1 ? 'next' : 'previous'
      : !vertical && event.key === 'ArrowRight' ? geometry.direction === -1 ? 'previous' : 'next'
      : undefined
    if (!step) return
    event.preventDefault()
    move(step, 'instant')
  }

  function onFocus(event: FocusEvent) {
    if (drag || !geometry.keylines || !(event.target instanceof Element)) return
    const item = event.target.closest('[data-slot="carousel-item"]')
    const index = items.findIndex(({ element }) => element === item)
    if (index < 0) return
    const stop = geometry.stops[Math.min(index, geometry.stops.length - 1)]
    if (stop === undefined) return
    scrollTo(stop, 'instant')
    render()
  }

  function pointerPosition(event: PointerEvent) {
    return geometry.strategy.kind === 'vertical' ? event.clientY : event.clientX * geometry.direction
  }

  function onPointerDown(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0 || event.pointerType !== 'mouse' || geometry.end <= 1) return
    if (event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable]')) return
    drag = { id: event.pointerId, origin: pointerPosition(event), position: position(), active: false }
  }

  function onPointerMove(event: PointerEvent) {
    if (!drag || drag.id !== event.pointerId) return
    const distance = drag.origin - pointerPosition(event)
    if (!drag.active && Math.abs(distance) < 5) return
    if (!drag.active) {
      drag.active = true
      track.setAttribute('data-carousel-dragging', '')
      track.setPointerCapture(event.pointerId)
    }
    event.preventDefault()
    scrollTo(clamp(drag.position + distance, 0, geometry.end), 'instant')
  }

  function onPointerEnd(event: PointerEvent) {
    if (!drag || drag.id !== event.pointerId) return
    const active = drag.active
    drag = undefined
    if (!active) return
    const offset = position()
    track.removeAttribute('data-carousel-dragging')
    if (geometry.strategy.kind !== 'free') {
      scrollTo(geometry.stops[nearestStop(geometry.stops, offset)] ?? offset, 'auto')
    }
    view.clearTimeout(clickTimeout)
    clickTimeout = view.setTimeout(() => { clickTimeout = 0 }, 0)
  }

  function onPointerLeave() {
    if (drag && !drag.active) drag = undefined
  }

  function onClick(event: MouseEvent) {
    if (!clickTimeout) return
    event.preventDefault()
    event.stopPropagation()
  }

  function onDragStart(event: DragEvent) {
    if (drag) event.preventDefault()
  }

  const onPrevious = () => move('previous', 'auto')
  const onNext = () => move('next', 'auto')
  const resize = new ResizeObserver(refresh)
  const mutation = new MutationObserver(refresh)
  mutation.observe(root, { attributes: true, attributeFilter: ['data-layout', 'dir', 'class', 'style'] })
  for (let ancestor = root.parentElement; ancestor; ancestor = ancestor.parentElement) {
    mutation.observe(ancestor, { attributes: true, attributeFilter: ['dir'] })
  }
  mutation.observe(stage, { childList: true })
  resize.observe(track)
  refresh()
  reducedMotion.addEventListener('change', queueRender, { signal })
  track.addEventListener('scroll', queueRender, { passive: true, signal })
  track.addEventListener('keydown', onKeydown, { signal })
  track.addEventListener('focusin', onFocus, { signal })
  track.addEventListener('pointerdown', onPointerDown, { signal })
  track.addEventListener('pointermove', onPointerMove, { signal })
  track.addEventListener('pointerup', onPointerEnd, { signal })
  track.addEventListener('pointercancel', onPointerEnd, { signal })
  track.addEventListener('lostpointercapture', onPointerEnd, { signal })
  track.addEventListener('pointerleave', onPointerLeave, { signal })
  track.addEventListener('dragstart', onDragStart, { signal })
  track.addEventListener('click', onClick, { capture: true, signal })
  previous?.addEventListener('click', onPrevious, { signal })
  next?.addEventListener('click', onNext, { signal })
  root.setAttribute('data-enhanced', '')

  return () => {
    mutation.disconnect()
    resize.disconnect()
    view.cancelAnimationFrame(animationFrame)
    view.clearTimeout(clickTimeout)
    listeners.abort()
    if (drag && track.hasPointerCapture(drag.id)) track.releasePointerCapture(drag.id)
    snapStops.remove()
    track.removeAttribute('data-carousel-dragging')
    track.removeAttribute('data-carousel-keylines')
    for (const property of trackProperties) track.style.removeProperty(property)
    for (const frame of paintedFrames) clearFrame(frame)
    previous?.removeAttribute('aria-disabled')
    next?.removeAttribute('aria-disabled')
    root.removeAttribute('data-carousel-rtl')
    root.removeAttribute('data-enhanced')
  }
}
