import { type ReactNode } from 'react'
import { type HTMLAttributes } from '../lib/parts'
export interface MenuGroupProps extends HTMLAttributes<'div', 'children'> {
  children?: ReactNode
}

export function MenuGroup({ children, ...props }: MenuGroupProps) {
  const { ...attributes } = props
  return (
    <ui-menu-group {...attributes} data-slot="menu-group">
      {children}
    </ui-menu-group>
  )
}
