import { useLayoutEffect, useState } from 'react'
import { guardOutsidePress, syncTriggerWidth } from '@southneuhof/loom-m3-core'
import type { Alignment, ClassValue, Side } from '@southneuhof/loom-m3-core'

export interface FloatingPositionProps {
  side?: Side
  align?: Alignment
  sideOffset?: number
  alignOffset?: number
  collisionPadding?: number
  arrowPadding?: number
  forceMount?: boolean
  anchor?: Element | string | null
  className?: ClassValue
}

export interface FloatingInteractionProps {
  preserveOutsideInteraction?: boolean | readonly string[]
  autoFocusOnOpen?: boolean
  restoreFocusOnClose?: boolean
}

export function floatingHostAttrs<T extends { style?: unknown }>({ style: _style, ...attrs }: T) {
  return attrs
}

export function useTriggerWidth(trigger: HTMLElement | null) {
  const [content, setContent] = useState<HTMLElement | null>(null)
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
