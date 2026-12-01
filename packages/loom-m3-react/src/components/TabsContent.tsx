import { useContext } from 'react'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { TabsPanel as Root } from '@ui-sdk/react/tabs'
import { Primitive, type PrimitiveOptions } from '../lib/Primitive'
import type { HTMLAttributes } from '../lib/attributes'
import { tabKey, TabsContext, type TabValue } from './Tabs'

export interface TabsContentProps extends HTMLAttributes<'div'>, PrimitiveOptions {
  value: TabValue
  forceMount?: boolean
}

export function TabsContent({ value, forceMount, as, asChild, className, children, ...props }: TabsContentProps) {
  const unmount = useContext(TabsContext)?.unmountOnHide ?? true
  return <Root {...props} value={tabKey(value)} keepMounted tabIndex={0} className={cn(className)} render={(bindings, state) => {
    const show = forceMount || state.selected || !unmount
    return <Primitive {...bindings} as={as} asChild={asChild && show} hidden={forceMount ? undefined : bindings.hidden}
      data-slot="tabs-content" data-state={state.selected ? 'active' : 'inactive'}>{show && children}</Primitive>
  }} />
}
