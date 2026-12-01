import { useContext, useLayoutEffect } from 'react'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { TabsIndicator, TabsList as Root } from '@ui-sdk/react/tabs'
import { Primitive, type PrimitiveOptions } from '../lib/Primitive'
import type { HTMLAttributes } from '../lib/attributes'
import { TabsContext } from './Tabs'

export interface TabsListProps extends HTMLAttributes<'div'>, Pick<PrimitiveOptions, 'as'> {
  loop?: boolean
  scrollable?: boolean
}

export function TabsList({ as, loop, scrollable, children, className, onFocus, ...props }: TabsListProps) {
  const setLoop = useContext(TabsContext)?.setLoop
  useLayoutEffect(() => {
    setLoop?.(loop)
    return () => setLoop?.(undefined)
  }, [setLoop, loop])

  return <Root {...props} className={cn(className)} data-slot="tabs-list" data-scrollable={scrollable ? '' : undefined}
    onFocus={event => {
      onFocus?.(event)
      if (!scrollable || !(event.target instanceof Element)) return
      const tab = event.target.closest('[role="tab"]')
      if (tab?.closest('[role="tablist"]') === event.currentTarget) tab.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    }} render={(bindings, state) => (
      <Primitive {...bindings} as={as} aria-orientation={state.orientation}>
        {children}
        <TabsIndicator data-slot="tabs-indicator" />
      </Primitive>
    )} />
}
