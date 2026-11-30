import { createContext, useContext, type ReactNode } from 'react'
import type { ActionAttributes } from '../lib/action-attributes'
import { useRipple } from '../lib/parts'

export const RailExpanded = createContext(false)

export interface NavigationItemProps extends ActionAttributes {
  active?: boolean
  as?: 'a' | 'button'
  icon?: ReactNode
  activeIcon?: ReactNode
  badge?: ReactNode
}

function NavigationItem({
  family, as: Tag, href, active, disabled, icon, activeIcon, badge, children, type = 'button', ...attributes
}: NavigationItemProps & { family: 'navigation-bar' | 'navigation-rail' }) {
  const expanded = useContext(RailExpanded)
  useRipple()
  const Control = Tag ?? (href ? 'a' : 'button')
  const slot = family + '-item'
  const rail = family === 'navigation-rail'
  return (
    <Control
      {...attributes}
      href={Control === 'a' && !disabled ? href : undefined}
      disabled={Control === 'button' ? disabled : undefined}
      type={Control === 'button' ? type : undefined}
      aria-disabled={disabled || undefined}
      aria-current={active ? 'page' : undefined}
      data-slot={slot}
      data-active={active || undefined}
    >
      <span data-slot={slot + '-indicator'} aria-hidden="true">
        {active ? activeIcon ?? icon : icon}
        {badge != null && (!rail || !expanded) && (
          <span data-slot={slot + (rail ? '-icon-badge' : '-badge')}>{badge}</span>
        )}
      </span>
      <span data-slot={slot + '-label'}>{children}</span>
      {rail && expanded && badge != null && <span data-slot={slot + '-badge'}>{badge}</span>}
    </Control>
  )
}

export function NavigationBarItem(props: NavigationItemProps) {
  return <NavigationItem {...props} family="navigation-bar" />
}

export function NavigationRailItem(props: NavigationItemProps) {
  return <NavigationItem {...props} family="navigation-rail" />
}
