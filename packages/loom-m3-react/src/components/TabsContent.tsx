import { type ReactNode } from 'react'
import '@southneuhof/loom-m3-core/styles/web-hidden.css'
import { type HTMLAttributes } from '../lib/parts'
export interface TabsContentProps extends HTMLAttributes<'div', 'value' | 'children'> {
  value: string

  children?: ReactNode
}

export function TabsContent({ children, ...props }: TabsContentProps) {
  const { ...attributes } = props
  return (
    <ui-tabs-panel {...attributes} data-slot="tabs-content" hidden>
      {children}
    </ui-tabs-panel>
  )
}
