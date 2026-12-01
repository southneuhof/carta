import type { MenuLayout } from '@southneuhof/loom-m3-core'
import { animateMenuItems } from '@southneuhof/loom-m3-core'
import { MENU_SIDE_OFFSET, SUBMENU_SIDE_OFFSET, resolveMenuSurface } from '@southneuhof/loom-m3-core/contracts'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { MenuContent as Root, MenuSubContent as Sub } from '@ui-sdk/react/menu'
import { FloatingSurface } from '../lib/FloatingSurface'
import { Primitive, type PrimitiveOptions } from '../lib/Primitive'
import type { HTMLAttributes } from '../lib/attributes'
import { useTriggerWidth, type FloatingInteractionProps, type FloatingPositionProps } from '../lib/floating'
import { useMenuPolicy } from './Menu'

export interface MenuContentProps extends HTMLAttributes<'div', 'className'>, PrimitiveOptions, FloatingPositionProps, FloatingInteractionProps {
  layout?: MenuLayout
  vibrant?: boolean
  loop?: boolean
  matchWidth?: boolean
}

export function MenuContent(props: MenuContentProps) {
  return <MenuSurface side="bottom" align="start" sideOffset={MENU_SIDE_OFFSET} {...props} />
}

export function MenuSurface({
  sub, trackWidth = !sub, side, align, sideOffset = SUBMENU_SIDE_OFFSET, alignOffset, collisionPadding, arrowPadding, anchor, forceMount, loop,
  layout = 'standard', vibrant, matchWidth, as, asChild, restoreFocusOnClose = true, autoFocusOnOpen = true,
  preserveOutsideInteraction, className, style, children, onTransitionRun, dir, 'data-slot': slot, ...props
}: MenuContentProps & { sub?: boolean; trackWidth?: boolean }) {
  const context = useMenuPolicy({ loop, autoFocusOnOpen, preserveOutsideInteraction })
  const setContent = useTriggerWidth(trackWidth ? context?.trigger ?? null : null)
  const Content = sub ? Sub : Root
  const childHost = asChild || as === 'template'

  return <Content {...props} ref={setContent} side={side} align={align} sideOffset={sideOffset} alignOffset={alignOffset}
    collisionPadding={collisionPadding} arrowPadding={arrowPadding} anchor={anchor} keepMounted={forceMount}
    finalFocus={restoreFocusOnClose ? undefined : 'none'} dir={dir ?? context?.dir}
    className={cn('m3-menu-motion', childHost && className)} onTransitionRun={event => {
      onTransitionRun?.(event)
      animateMenuItems(event.nativeEvent)
    }} render={(bindings, state) => (
      <Primitive {...bindings} as={as} asChild={asChild} style={childHost ? { ...bindings.style, ...style } : bindings.style}
        data-slot={slot ?? 'menu-content'} data-menu-shadow={childHost ? undefined : ''} data-surface={resolveMenuSurface(layout, vibrant)}
        data-state={state.open ? 'open' : 'closed'} data-match-width={matchWidth ? 'expand' : undefined}>
        {childHost ? children : <FloatingSurface style={style} className={className}>{children}</FloatingSurface>}
      </Primitive>
    )} />
}
