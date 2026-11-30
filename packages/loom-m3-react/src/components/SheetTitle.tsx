import { type ReactNode } from 'react'
import { type HTMLAttributes } from '../lib/parts'
export interface SheetTitleProps extends HTMLAttributes<'h2', 'children'> {
  children?: ReactNode
}

export function SheetTitle({ children, ...props }: SheetTitleProps) {
  return (
    <ui-dialog-title as-child>
      <h2 {...props} data-slot="sheet-title" data-loom-slot="sheet-title">
        {children}
      </h2>
    </ui-dialog-title>
  )
}
