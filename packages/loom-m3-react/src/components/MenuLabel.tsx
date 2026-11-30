import { type ReactNode } from 'react'
import { type HTMLAttributes } from '../lib/parts'
export interface MenuLabelProps extends HTMLAttributes<'div', 'children'> {
  children?: ReactNode
}

export function MenuLabel({ children, ...props }: MenuLabelProps) {
  const { ...attributes } = props
  return (
    <ui-menu-group-label {...attributes} data-slot="menu-label">
      {children}
    </ui-menu-group-label>
  )
}
