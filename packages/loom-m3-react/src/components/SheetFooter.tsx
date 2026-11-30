import { type ReactNode } from 'react'
import { type HTMLAttributes } from '../lib/parts'
export interface SheetFooterProps extends HTMLAttributes<'div', 'children'> {
  children?: ReactNode
}

export function SheetFooter({ children, ...props }: SheetFooterProps) {
  const { ...attributes } = props
  return (
    <div {...attributes} data-slot="sheet-footer">
      {children}
    </div>
  )
}
