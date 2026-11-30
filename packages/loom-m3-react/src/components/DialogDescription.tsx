import { type ReactNode } from 'react'
import { type HTMLAttributes } from '../lib/parts'
export interface DialogDescriptionProps extends HTMLAttributes<'div', 'children'> {
  children?: ReactNode
}

export function DialogDescription({ children, ...props }: DialogDescriptionProps) {
  const { ...attributes } = props
  return (
    <ui-dialog-description {...attributes} data-slot="dialog-description">
      {children}
    </ui-dialog-description>
  )
}
