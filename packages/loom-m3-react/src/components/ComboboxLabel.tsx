import { type ReactNode } from 'react'
import { type HTMLAttributes } from '../lib/parts'
export interface ComboboxLabelProps extends HTMLAttributes<'div', 'children'> {
  children?: ReactNode
}

export function ComboboxLabel({ children, ...props }: ComboboxLabelProps) {
  return (
    <ui-combobox-group-label {...props} data-slot="combobox-label" data-loom-slot="combobox-label">
      {children}
    </ui-combobox-group-label>
  )
}
