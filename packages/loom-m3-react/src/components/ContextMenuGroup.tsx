import { type ReactNode } from 'react'
import { type HTMLAttributes } from '../lib/parts'
export interface ContextMenuGroupProps extends HTMLAttributes<'div', 'children'> {
  children?: ReactNode
}

export function ContextMenuGroup({ children, ...props }: ContextMenuGroupProps) {
  const { ...attributes } = props
  return (
    <ui-menu-group {...attributes} data-slot="context-menu-group" data-loom-slot="context-menu-group">
      {children}
    </ui-menu-group>
  )
}
