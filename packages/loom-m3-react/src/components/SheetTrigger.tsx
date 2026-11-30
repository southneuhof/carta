import { type ReactNode } from 'react'
import { type HTMLAttributes } from '../lib/parts'
export interface SheetTriggerProps extends HTMLAttributes<'button', 'children'> {
  asChild?: boolean
  children?: ReactNode
}

export function SheetTrigger({ children, ...props }: SheetTriggerProps) {
  const { asChild, disabled, ...attributes } = props
  return (
    <ui-dialog-trigger disabled={disabled}>
      {asChild ? children : <button
        {...attributes}
        type="button"
        disabled={disabled}
        data-slot="sheet-trigger"
        data-loom-slot="sheet-trigger"
      >
        {children}
      </button>}
    </ui-dialog-trigger>
  )
}
