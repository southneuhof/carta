import { createContext, useState, type ReactNode } from 'react'
import type { Orientation, TabsVariant } from '@southneuhof/loom-m3-core'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { Tabs as Root } from '@ui-sdk/react/tabs'
import { Primitive, type PrimitiveOptions } from '../lib/Primitive'
import type { HTMLAttributes } from '../lib/attributes'

export type TabValue = string | number

export function tabKey(value: TabValue) {
  return typeof value === 'number' ? `n:${value}` : `s:${value}`
}

function tabValue(key: string | null) {
  if (key === null) return null
  return key.startsWith('n:') ? Number(key.slice(2)) : key.slice(2)
}

export const TabsContext = createContext<{ setLoop: (loop: boolean | undefined) => void; unmountOnHide: boolean } | null>(null)

export interface TabsProps extends HTMLAttributes<'div', 'defaultValue' | 'children'>, PrimitiveOptions {
  defaultValue?: TabValue
  modelValue?: TabValue | null
  onValueChange?: (value: TabValue | null) => void
  orientation?: Orientation
  variant?: TabsVariant
  activationMode?: 'automatic' | 'manual'
  activation?: 'automatic' | 'manual'
  loop?: boolean
  unmountOnHide?: boolean
  children?: ReactNode | ((scope: { modelValue: TabValue | null }) => ReactNode)
}

export function Tabs({
  defaultValue, modelValue, onValueChange, orientation = 'horizontal', variant = 'primary', activationMode, activation,
  loop = true, unmountOnHide = true, as, asChild, className, children, ...props
}: TabsProps) {
  const [listLoop, setLoop] = useState<boolean>()
  return (
    <TabsContext.Provider value={{ setLoop, unmountOnHide }}>
      <Root {...props} data-slot="tabs" data-variant={variant} className={cn(className)} orientation={orientation}
        activation={activationMode ?? activation} loop={listLoop ?? loop}
        value={modelValue == null ? modelValue : tabKey(modelValue)}
        defaultValue={defaultValue === undefined ? null : tabKey(defaultValue)}
        onValueChange={key => onValueChange?.(tabValue(key))} render={(bindings, state) => (
          <Primitive {...bindings} as={as} asChild={asChild}>
            {typeof children === 'function' ? children({ modelValue: tabValue(state.value) }) : children}
          </Primitive>
        )} />
    </TabsContext.Provider>
  )
}
