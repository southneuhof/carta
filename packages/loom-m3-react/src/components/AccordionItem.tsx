import { type ReactNode } from 'react'
import { type HTMLAttributes } from '../lib/parts'
export interface AccordionItemProps extends HTMLAttributes<'div', 'value' | 'disabled' | 'children'> {
  value: string
  disabled?: boolean

  children?: ReactNode
}

export function AccordionItem({ children, ...props }: AccordionItemProps) {
  const { ...attributes } = props
  return (
    <ui-accordion-item {...attributes} data-slot="accordion-item">
      {children}
    </ui-accordion-item>
  )
}
