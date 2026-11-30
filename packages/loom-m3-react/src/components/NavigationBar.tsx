import { type ReactNode } from 'react'
import { type HTMLAttributes, useRipple } from '../lib/parts'
export interface NavigationBarProps extends HTMLAttributes<'nav', 'itemLayout' | 'ariaLabel' | 'children'> {
  itemLayout?: 'vertical' | 'horizontal-medium'
  ariaLabel?: string

  children?: ReactNode
}

export function NavigationBar({ children, ...props }: NavigationBarProps) {
  useRipple()
  const {
    itemLayout = 'vertical',
    ariaLabel = 'Primary navigation',
    'aria-label': ariaLabelAttribute,
    ...attributes
  } = props
  return (
    <nav
      {...attributes}
      aria-label={ariaLabelAttribute ?? ariaLabel}
      data-slot="navigation-bar"
      data-item-layout={itemLayout}
    >
      {children}
    </nav>
  )
}
