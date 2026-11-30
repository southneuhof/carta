import { type ReactNode } from 'react'
import { type HTMLAttributes, useRipple } from '../lib/parts'
export interface SelectItemProps extends HTMLAttributes<'div', 'value' | 'disabled' | 'label' | 'children'> {
  value: string
  disabled?: boolean
  label?: string

  children?: ReactNode
}

export function SelectItem({ children, ...props }: SelectItemProps) {
  useRipple()
  const { ...attributes } = props
  return (
    <ui-select-item {...attributes} data-slot="select-item">
      <ui-select-item-text data-slot="select-item-text">{children}</ui-select-item-text>
      <ui-select-item-indicator data-slot="select-item-indicator" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="m5 12 4 4L19 6" />
        </svg>
      </ui-select-item-indicator>
    </ui-select-item>
  )
}
