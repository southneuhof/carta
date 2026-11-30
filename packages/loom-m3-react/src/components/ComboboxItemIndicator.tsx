import { type ReactNode } from 'react'
import { type HTMLAttributes } from '../lib/parts'
export interface ComboboxItemIndicatorProps extends HTMLAttributes<'span', 'forceMount' | 'children'> {
  forceMount?: boolean

  children?: ReactNode
}

export function ComboboxItemIndicator({ children, ...props }: ComboboxItemIndicatorProps) {
  const { forceMount, ...attributes } = props
  return (
    <ui-combobox-item-indicator
      {...attributes}
      data-slot="combobox-item-indicator"
      aria-hidden="true"
      keep-mounted={forceMount}
    >
      {children}
    </ui-combobox-item-indicator>
  )
}
