import { createContext } from 'react'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { MenuGroup as Root } from '@ui-sdk/react/menu'
import { Primitive, type PrimitiveOptions } from '../lib/Primitive'
import type { HTMLAttributes } from '../lib/attributes'

export const InMenuGroup = createContext(false)
export type MenuGroupProps = HTMLAttributes<'div'> & PrimitiveOptions

export function MenuGroup({ as, asChild, children, className, 'data-slot': slot = 'menu-group', ...props }: MenuGroupProps) {
  return (
    <InMenuGroup.Provider value={true}>
      <Root {...props} className={cn(className)} render={bindings => (
        <Primitive {...bindings} as={as} asChild={asChild} data-slot={slot}>{children}</Primitive>
      )} />
    </InMenuGroup.Provider>
  )
}
