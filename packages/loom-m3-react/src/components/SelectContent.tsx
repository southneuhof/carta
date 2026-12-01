import { useContext } from 'react'
import type { MenuLayout } from '@southneuhof/loom-m3-core'
import { animateMenuItems } from '@southneuhof/loom-m3-core'
import { SELECT_SIDE_OFFSET, resolveMenuSurface } from '@southneuhof/loom-m3-core/contracts'
import { SelectContent as Content } from '@ui-sdk/react/select'
import { FloatingSurface } from '../lib/FloatingSurface'
import type { HTMLAttributes } from '../lib/attributes'
import { useTriggerWidth, type FloatingPositionProps } from '../lib/floating'
import { SelectTriggerContext } from './Select'

export interface SelectContentProps extends HTMLAttributes<'div', 'className' | 'position'>, FloatingPositionProps {
  layout?: MenuLayout
  vibrant?: boolean
  matchWidth?: boolean
  position?: 'popper' | 'item-aligned'
}

export function SelectContent({
  layout = 'standard', vibrant, matchWidth, position = 'popper', side, align, sideOffset = SELECT_SIDE_OFFSET,
  alignOffset, collisionPadding, arrowPadding, anchor, forceMount, className, style, children, onTransitionRun, ...props
}: SelectContentProps) {
  const trigger = useContext(SelectTriggerContext)?.trigger
  const setContent = useTriggerWidth(anchor, trigger)
  return <Content {...props} side={side} align={align} sideOffset={sideOffset} alignOffset={alignOffset}
    collisionPadding={collisionPadding} arrowPadding={arrowPadding} anchor={anchor} keepMounted={forceMount}
    alignItemWithTrigger={position === 'item-aligned'} className="m3-menu-motion" data-slot="select-content"
    data-surface={resolveMenuSurface(layout, vibrant)} ref={setContent} data-menu-shadow="" data-match-width={matchWidth ? 'exact' : undefined}
    onTransitionRun={event => {
      onTransitionRun?.(event)
      animateMenuItems(event.nativeEvent)
    }} render={bindings => (
      <div {...bindings}><FloatingSurface data-slot="select-viewport" style={style} className={className}>{children}</FloatingSurface></div>
    )} />
}
