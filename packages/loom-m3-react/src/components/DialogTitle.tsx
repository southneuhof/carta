import { type ReactNode } from 'react'
import { type HTMLAttributes } from '../lib/parts'
export interface DialogTitleProps extends HTMLAttributes<'div', 'children'> {
  children?: ReactNode
}

export function DialogTitle({ children, ...props }: DialogTitleProps) {
  const { ...attributes } = props
  return (
    <ui-dialog-title {...attributes} data-slot="dialog-title">
      {children}
    </ui-dialog-title>
  )
}
