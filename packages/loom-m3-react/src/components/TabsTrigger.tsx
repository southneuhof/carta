import type { ReactNode } from 'react'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { TabsTab as Root } from '@ui-sdk/react/tabs'
import { Primitive, type PrimitiveOptions } from '../lib/Primitive'
import type { HTMLAttributes } from '../lib/attributes'
import { useRipple } from '../lib/useRipple'
import { tabKey, type TabValue } from './Tabs'

export interface TabsTriggerProps extends HTMLAttributes<'button', 'value'>, PrimitiveOptions {
  value: TabValue
  icon?: ReactNode
}

export function TabsTrigger({ icon, children, value, disabled, as = 'button', asChild, className, ...props }: TabsTriggerProps) {
  useRipple()
  return <Root {...props} value={tabKey(value)} disabled={disabled} className={cn(className)} render={(bindings, state) => (
    <Primitive {...bindings} as={as} asChild={asChild} disabled={disabled || undefined}
      data-slot="tabs-trigger" data-state={state.selected ? 'active' : 'inactive'}>
      {icon != null && !asChild && as !== 'template' && <span data-slot="tabs-trigger-icon" aria-hidden="true">{icon}</span>}
      {children}
    </Primitive>
  )} />
}
