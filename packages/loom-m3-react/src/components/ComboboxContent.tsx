import { useContext } from 'react'
import { animateMenuItems } from '@southneuhof/loom-m3-core'
import { SELECT_SIDE_OFFSET, resolveMenuSurface } from '@southneuhof/loom-m3-core/contracts'
import { ComboboxContent as Content } from '@ui-sdk/react/combobox'
import { FloatingSurface } from '../lib/FloatingSurface'
import { useTriggerWidth } from '../lib/floating'
import { ComboboxContext } from './Combobox'
import type { SelectContentProps } from './SelectContent'

export type ComboboxContentProps = Omit<SelectContentProps, 'position'>

export function ComboboxContent({
  layout = 'standard', vibrant, matchWidth, side, align, sideOffset = SELECT_SIDE_OFFSET,
  alignOffset, collisionPadding, arrowPadding, anchor, forceMount, className, style, children, onTransitionRun, ...props
}: ComboboxContentProps) {
  const root = useContext(ComboboxContext)
  const setContent = useTriggerWidth(anchor, root?.anchor ?? root?.input)
  return <Content {...props} side={side} align={align} sideOffset={sideOffset} alignOffset={alignOffset}
    collisionPadding={collisionPadding} arrowPadding={arrowPadding} anchor={anchor ?? root?.anchor} keepMounted={forceMount}
    className="m3-menu-motion" data-slot="combobox-content" data-surface={resolveMenuSurface(layout, vibrant)}
    ref={setContent} data-menu-shadow="" data-match-width={matchWidth ? 'exact' : undefined}
    onTransitionRun={event => {
      onTransitionRun?.(event)
      animateMenuItems(event.nativeEvent)
    }} render={bindings => (
      <div {...bindings}><FloatingSurface data-slot="combobox-viewport" style={style} className={className}>{children}</FloatingSurface></div>
    )} />
}
