import { createContext, useContext, type ReactNode } from 'react'
import type { ActionAttributes } from '../lib/action-attributes'
import { ActionControl } from '../lib/ActionControl'

export const RailExpanded = createContext(false)

export interface NavigationItemProps extends ActionAttributes {
  active?: boolean
  icon?: ReactNode
  activeIcon?: ReactNode
  badge?: ReactNode
}

function NavigationItem({
  family, active = false, icon, activeIcon, badge, children, ...props
}: NavigationItemProps & { family: 'navigation-bar' | 'navigation-rail' }) {
  const expanded = useContext(RailExpanded)
  const slot = family === 'navigation-rail' ? 'navigation-rail-item' : 'navigation-bar-item'
  const rail = family === 'navigation-rail'
  return (
    <ActionControl
      {...props}
      slotName={slot}
      aria-current={active ? 'page' : undefined}
      data-active={active}
    >
      {props.asChild || props.as === 'template' ? children : <>
        <span data-slot={slot + '-indicator'} aria-hidden="true">
          {active ? activeIcon ?? icon : icon}
          {badge != null && (!rail || !expanded) && (
            <span data-slot={slot + (rail ? '-icon-badge' : '-badge')}>{badge}</span>
          )}
        </span>
        <span data-slot={slot + '-label'}>{children}</span>
        {rail && expanded && badge != null && <span data-slot={slot + '-badge'}>{badge}</span>}
      </>}
    </ActionControl>
  )
}

export function NavigationBarItem(props: NavigationItemProps) {
  return <NavigationItem {...props} family="navigation-bar" />
}

export function NavigationRailItem(props: NavigationItemProps) {
  return <NavigationItem {...props} family="navigation-rail" />
}
