import { type ReactNode } from 'react'
import '@southneuhof/loom-m3-web/styles.css'
import { type HTMLAttributes, useWebParts } from '../lib/parts'
export interface TabsListProps extends HTMLAttributes<'div', 'scrollable' | 'children'> {
  scrollable?: boolean

  children?: ReactNode
}
async function register() {
  const { installTabsScroll } = await import('@southneuhof/loom-m3-web/tabs-scroll')
  installTabsScroll()
}
export function TabsList({ children, ...props }: TabsListProps) {
  useWebParts(register)
  const { scrollable, ...attributes } = props
  return (
    <ui-tabs-list {...attributes} data-slot="tabs-list" data-scrollable={scrollable ? '' : undefined}>
      {children}
      <ui-tabs-indicator data-slot="tabs-indicator" aria-hidden="true" />
    </ui-tabs-list>
  )
}
