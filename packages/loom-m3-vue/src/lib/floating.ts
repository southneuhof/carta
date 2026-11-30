import { guardOutsidePress, syncTriggerWidth } from '@southneuhof/loom-m3-core'
import type { Alignment, ClassValue, MenuLayout, MenuSurface, Side } from '@southneuhof/loom-m3-core'
import { shallowRef, watchPostEffect } from 'vue'

export interface FloatingPositionProps {
  side?: Side
  align?: Alignment
  sideOffset?: number
  alignOffset?: number
  collisionPadding?: number
  arrowPadding?: number
  avoidCollisions?: boolean
  forceMount?: boolean
  anchor?: Element | string | null
  class?: ClassValue
}

export interface FloatingInteractionProps {
  preserveOutsideInteraction?: boolean | readonly string[]
  autoFocusOnOpen?: boolean
  restoreFocusOnClose?: boolean
}

export function menuSurfaceName(layout: MenuLayout, vibrant: boolean): MenuSurface {
  if (!vibrant) return layout
  return layout === 'grouped' ? 'grouped-vibrant' : 'vibrant'
}

export function floatingHostAttrs({ style: _style, ...attrs }: Record<string, unknown>) {
  return attrs
}

export function asHTMLElement(instance: unknown): HTMLElement | null {
  if (typeof HTMLElement === 'undefined') return null
  const element = instance && typeof instance === 'object' && '$el' in instance ? instance.$el : instance
  return element instanceof HTMLElement ? element : null
}

export function useTriggerWidth(trigger: () => HTMLElement | null) {
  const content = shallowRef<HTMLElement | null>(null)
  watchPostEffect(cleanup => {
    const anchor = trigger()
    const panel = content.value
    if (!anchor || !panel) return

    const measurement = panel.ownerDocument.createElement('span')
    const stop = syncTriggerWidth(anchor, measurement)
    const property = '--m3-trigger-width'
    const previous = panel.style.getPropertyValue(property)
    const previousPriority = panel.style.getPropertyPriority(property)
    const view = panel.ownerDocument.defaultView
    let width = ''
    let frame: number | undefined
    const update = () => {
      width = measurement.style.getPropertyValue(property)
      panel.style.setProperty(property, width)
    }
    update()

    const observer = new MutationObserver(() => {
      if (frame !== undefined || !view) return
      frame = view.requestAnimationFrame(() => {
        frame = undefined
        update()
      })
    })
    observer.observe(measurement, { attributes: true, attributeFilter: ['style'] })
    cleanup(() => {
      stop()
      observer.disconnect()
      if (frame !== undefined) view?.cancelAnimationFrame(frame)
      if (panel.style.getPropertyValue(property) === width) panel.style.setProperty(property, previous, previousPriority)
    })
  })

  return (instance: unknown) => {
    content.value = asHTMLElement(instance)
  }
}

export function preserveOutsidePress(
  details: { reason?: string; event?: Event; cancel?: () => void },
  preserve: FloatingInteractionProps['preserveOutsideInteraction'],
) {
  return Boolean(preserve && guardOutsidePress(
    { reason: details.reason, originalEvent: details.event, cancel: details.cancel },
    preserve === true ? undefined : preserve,
  ))
}
