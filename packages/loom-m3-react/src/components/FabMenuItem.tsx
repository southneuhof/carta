import { useCallback, type ReactNode } from 'react'
import { type HTMLAttributes, useBinding, useRipple } from '../lib/parts'
export interface FabMenuItemProps extends HTMLAttributes<'button', 'icon' | 'children' | 'onSelect'> {
  icon?: ReactNode
  children?: ReactNode
  onSelect?: (event: Event) => void
}

export function FabMenuItem({ icon, children, onSelect, ...props }: FabMenuItemProps) {
  useRipple()
  const ref = useBinding(useCallback((button: HTMLButtonElement) => {
    if (!onSelect) return
    button.addEventListener('select', onSelect)
    return () => button.removeEventListener('select', onSelect)
  }, [onSelect]))
  const { disabled, ...attributes } = props
  return (
    <button
      {...attributes}
      ref={ref}
      type="button"
      disabled={disabled}
      data-slot="fab-menu-item"
      data-m3-action="fab-menu-item"
      data-disabled={disabled ? '' : undefined}
    >
      {Boolean(icon) && (
        <span data-slot="fab-menu-item-icon" aria-hidden="true">
          {icon}
        </span>
      )}
      {children}
    </button>
  )
}
