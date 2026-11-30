import { type ReactNode } from 'react'
import { type HTMLAttributes } from '../lib/parts'
export interface ComboboxEmptyProps extends HTMLAttributes<'div', 'children'> {
  children?: ReactNode
}

export function ComboboxEmpty({ children, ...props }: ComboboxEmptyProps) {
  return (
    <ui-combobox-empty {...props} data-slot="combobox-empty" hidden>
      {children}
    </ui-combobox-empty>
  )
}
