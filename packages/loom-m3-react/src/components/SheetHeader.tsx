import { type ReactNode } from 'react'
import { type HTMLAttributes } from '../lib/parts'
export interface SheetHeaderProps extends HTMLAttributes<'div', 'children'> {
  children?: ReactNode
}

export function SheetHeader({ children, ...props }: SheetHeaderProps) {
  const { ...attributes } = props
  return (
    <div {...attributes} data-slot="sheet-header">
      {children}
    </div>
  )
}
