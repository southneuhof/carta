import { type ReactNode } from 'react'
import { type HTMLAttributes } from '../lib/parts'
export interface ComboboxGroupProps extends HTMLAttributes<'div', 'children'> {
  children?: ReactNode
}

export function ComboboxGroup({ children, ...props }: ComboboxGroupProps) {
  return (
    <ui-combobox-group {...props} data-slot="combobox-group">
      {children}
    </ui-combobox-group>
  )
}
