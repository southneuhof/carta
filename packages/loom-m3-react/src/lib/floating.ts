import { useLayoutEffect, useState } from 'react'
import { guardOutsidePress, syncTriggerWidth } from '@southneuhof/loom-m3-core'
import type { Alignment, ClassValue, Side } from '@southneuhof/loom-m3-core'

export type FloatingReference = { getBoundingClientRect: () => Pick<DOMRect, 'x' | 'y' | 'width' | 'height'> }

export interface FloatingPositionProps {
  side?: Side
  align?: Alignment
  sideOffset?: number
  alignOffset?: number
  collisionPadding?: number
  arrowPadding?: number
  forceMount?: boolean
  anchor?: FloatingReference | Element | string | null
  className?: ClassValue
}

export interface FloatingInteractionProps {
  preserveOutsideInteraction?: boolean | readonly string[]
  autoFocusOnOpen?: boolean
  restoreFocusOnClose?: boolean
}

export function useTriggerWidth(reference: unknown, fallback: HTMLElement | null = null) {
  const [content, setContent] = useState<HTMLElement | null>(null)
  const trigger = typeof HTMLElement !== 'undefined' && reference instanceof HTMLElement ? reference : fallback
  useLayoutEffect(() => syncTriggerWidth(trigger, content), [trigger, content])
  return setContent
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

export function floatingContainer(target: boolean | string | HTMLElement, local: HTMLElement | null = null) {
  if (target === false) return local
  if (typeof target === 'string') return typeof document === 'undefined' ? null : document.querySelector(target)
  if (typeof target === 'object') return target
}
