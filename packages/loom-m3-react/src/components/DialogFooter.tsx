import { type ReactNode } from 'react'
import { type HTMLAttributes } from '../lib/parts'
export interface DialogFooterProps extends HTMLAttributes<'div', 'children'> {
  children?: ReactNode
}

export function DialogFooter({ children, ...props }: DialogFooterProps) {
  const { ...attributes } = props
  return (
    <div {...attributes} data-slot="dialog-footer">
      {children}
    </div>
  )
}
