import { type ReactNode } from 'react'
import { type HTMLAttributes } from '../lib/parts'
export interface ContextMenuTriggerProps extends HTMLAttributes<'div', 'disabled' | 'children'> {
  disabled?: boolean

  children?: ReactNode
}

export function ContextMenuTrigger({ children, ...props }: ContextMenuTriggerProps) {
  const { disabled, tabIndex = disabled ? undefined : 0, ...attributes } = props
  return (
    <ui-menu-context-trigger
      {...attributes}
      disabled={disabled}
      tabIndex={tabIndex}
      data-slot="context-menu-trigger"
      data-loom-slot="context-menu-trigger"
      aria-haspopup="menu"
    >
      {children}
    </ui-menu-context-trigger>
  )
}
