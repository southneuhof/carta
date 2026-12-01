import { type ReactNode } from 'react'
import { type HTMLAttributes, useRipple } from '../lib/parts'
export interface SheetCloseProps extends HTMLAttributes<'button', 'ariaLabel' | 'children'> {
  ariaLabel?: string

  asChild?: boolean
  children?: ReactNode
}

export function SheetClose({ children, ...props }: SheetCloseProps) {
  useRipple()
  const { asChild, ariaLabel, 'aria-label': ariaLabelAttribute = ariaLabel, ...attributes } = props
  return (
    <ui-dialog-close>
      {asChild ? children : <button
        {...attributes}
        type="button"
        data-slot="sheet-close"
        data-m3-action="sheet-close"
        aria-label={ariaLabelAttribute}
      >
        {children}
      </button>}
    </ui-dialog-close>
  )
}
