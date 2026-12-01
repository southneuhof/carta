import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { type ReactNode } from 'react'
import type { HTMLAttributes } from '../lib/attributes'
export interface NavigationBarProps extends HTMLAttributes<'nav', 'itemLayout' | 'ariaLabel' | 'children'> {
  itemLayout?: 'vertical' | 'horizontal-medium'
  ariaLabel?: string

  children?: ReactNode
}

export function NavigationBar({ children, ...props }: NavigationBarProps) {
  const {
    itemLayout = 'vertical',
    ariaLabel = 'Primary navigation',
    'aria-label': ariaLabelAttribute,
    ...attributes
  } = props
  return (
    <nav
      {...attributes}
      className={cn(attributes.className)}
      aria-label={ariaLabelAttribute ?? ariaLabel}
      data-slot="navigation-bar"
      data-item-layout={itemLayout}
    >
      {children}
    </nav>
  )
}
