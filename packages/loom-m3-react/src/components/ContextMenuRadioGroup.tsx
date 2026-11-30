import { type ReactNode } from 'react'
import { type HTMLAttributes } from '../lib/parts'
export interface ContextMenuRadioGroupProps extends HTMLAttributes<'div', 'modelValue' | 'children'> {
  modelValue?: string

  children?: ReactNode
}

export function ContextMenuRadioGroup({ children, ...props }: ContextMenuRadioGroupProps) {
  const { 'data-slot': slot = 'context-menu-radio-group', modelValue, ...attributes } = props
  return (
    <ui-menu-radio-group
      {...attributes}
      data-slot={slot}
      data-loom-slot={slot}
      default-value={modelValue}
    >
      {children}
    </ui-menu-radio-group>
  )
}
