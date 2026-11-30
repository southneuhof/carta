import { type ReactNode } from 'react'
import '@southneuhof/loom-m3-core/styles/web-hidden.css'
import { type HTMLAttributes } from '../lib/parts'
export interface AccordionContentProps extends HTMLAttributes<'div', 'children'> {
  children?: ReactNode
}

export function AccordionContent({ children, ...props }: AccordionContentProps) {
  const { ...attributes } = props
  return (
    <ui-accordion-panel {...attributes} data-slot="accordion-panel" hidden>
      <div data-slot="accordion-content">{children}</div>
    </ui-accordion-panel>
  )
}
