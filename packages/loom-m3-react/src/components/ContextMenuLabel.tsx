import { type ReactNode } from 'react'
import { type HTMLAttributes } from '../lib/parts'
export interface ContextMenuLabelProps extends HTMLAttributes<'div', 'children'> {
  children?: ReactNode
}

export function ContextMenuLabel({ children, ...props }: ContextMenuLabelProps) {
  const { ...attributes } = props
  return (
    <ui-menu-group-label {...attributes} data-slot="context-menu-label" data-loom-slot="context-menu-label">
      {children}
    </ui-menu-group-label>
  )
}
