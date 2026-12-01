import { useContext, type ReactNode } from 'react'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import type { HTMLAttributes } from '../lib/attributes'
import { useRipple } from '../lib/useRipple'
import { FabMenuClose } from './FabMenu'

export interface FabMenuItemProps extends HTMLAttributes<'button', 'onSelect'> {
  icon?: ReactNode
  onSelect?: (event: MouseEvent) => void
}

export function FabMenuItem({ icon, children, onSelect, onClick, disabled, className, ...props }: FabMenuItemProps) {
  useRipple()
  const close = useContext(FabMenuClose)
  return (
    <button
      {...props}
      type="button"
      disabled={disabled}
      data-slot="fab-menu-item"
      data-m3-action="fab-menu-item"
      data-disabled={disabled ? '' : undefined}
      className={cn(className)}
      onClick={event => {
        if (disabled) return
        onClick?.(event)
        onSelect?.(event.nativeEvent)
        close?.()
      }}
    >
      {icon != null && <span data-slot="fab-menu-item-icon" aria-hidden="true">{icon}</span>}
      {children}
    </button>
  )
}
