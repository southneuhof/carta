import { type ReactNode } from 'react'
import { type HTMLAttributes } from '../lib/parts'
export interface DialogHeaderProps extends HTMLAttributes<'div', 'children'> {
  children?: ReactNode
}

export function DialogHeader({ children, ...props }: DialogHeaderProps) {
  const { ...attributes } = props
  return (
    <div {...attributes} data-slot="dialog-header">
      {children}
    </div>
  )
}
