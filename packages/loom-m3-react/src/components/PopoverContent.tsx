import { useContext, useLayoutEffect, useState } from 'react'
import { animateMenuItems } from '@southneuhof/loom-m3-core'
import { POPOVER_SIDE_OFFSET } from '@southneuhof/loom-m3-core/contracts'
import { PopoverContent as Content } from '@ui-sdk/react/popover'
import { FloatingSurface } from '../lib/FloatingSurface'
import { floatingContainer, useTriggerWidth, type FloatingInteractionProps, type FloatingPositionProps } from '../lib/floating'
import type { HTMLAttributes } from '../lib/attributes'
import type { ModalTeleport } from '../lib/modal'
import { PopoverContext } from './Popover'

export interface PopoverContentProps extends HTMLAttributes<'div', 'className'>, FloatingPositionProps, FloatingInteractionProps {
  matchWidth?: boolean
  vibrant?: boolean
  teleport?: ModalTeleport
}

export function PopoverContent({
  side = 'bottom', align = 'center', sideOffset = POPOVER_SIDE_OFFSET, alignOffset, collisionPadding, arrowPadding,
  anchor, forceMount, matchWidth, vibrant, teleport = true, autoFocusOnOpen = true, restoreFocusOnClose = true,
  preserveOutsideInteraction, className, style, children, 'data-slot': slot, onTransitionRun, ...props
}: PopoverContentProps) {
  const context = useContext(PopoverContext)
  const setPreserve = context?.setPreserve
  const reference = anchor ?? context?.anchor
  const setContent = useTriggerWidth(reference, context?.trigger)
  const [local, setLocal] = useState<HTMLSpanElement | null>(null)
  useLayoutEffect(() => {
    setPreserve?.(preserveOutsideInteraction)
    return () => setPreserve?.(undefined)
  }, [setPreserve, preserveOutsideInteraction])

  return (
    <>
      {teleport === false && <span ref={setLocal} style={{ display: 'contents' }} />}
      {(teleport !== false || local) && (
        <Content {...props} ref={setContent} anchor={reference} container={floatingContainer(teleport, local)}
          align={align} side={side} sideOffset={sideOffset} alignOffset={alignOffset} collisionPadding={collisionPadding}
          arrowPadding={arrowPadding} keepMounted={forceMount} initialFocus={autoFocusOnOpen ? 'auto' : 'none'}
          finalFocus={restoreFocusOnClose ? undefined : 'none'} data-slot={slot ?? 'popover-content'} data-menu-shadow=""
          data-surface={vibrant ? 'vibrant' : 'standard'} data-match-width={matchWidth || undefined}
          className="m3-menu-motion" onTransitionRun={event => {
            onTransitionRun?.(event)
            animateMenuItems(event.nativeEvent)
          }} render={bindings => (
            <div {...bindings} aria-labelledby={props['aria-label'] != null ? props['aria-labelledby'] : bindings['aria-labelledby']}>
              <FloatingSurface style={style} className={className}>{children}</FloatingSurface>
            </div>
          )} />
      )}
    </>
  )
}
