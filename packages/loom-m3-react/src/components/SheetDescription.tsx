import { type ReactNode } from 'react'
import { type HTMLAttributes } from '../lib/parts'
export interface SheetDescriptionProps extends HTMLAttributes<'p', 'children'> {
  children?: ReactNode
}

export function SheetDescription({ children, ...props }: SheetDescriptionProps) {
  return (
    <ui-dialog-description as-child>
      <p {...props} data-slot="sheet-description" data-loom-slot="sheet-description">
        {children}
      </p>
    </ui-dialog-description>
  )
}
