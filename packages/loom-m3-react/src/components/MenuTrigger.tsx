import { useContext } from 'react'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { MenuTrigger as Root } from '@ui-sdk/react/menu'
import { Primitive, type PrimitiveOptions } from '../lib/Primitive'
import type { HTMLAttributes } from '../lib/attributes'
import { MenuContext } from './Menu'

export type MenuTriggerProps = HTMLAttributes<'button'> & PrimitiveOptions

export function MenuTrigger({ as = 'button', asChild, children, className, dir, 'data-slot': slot, ...props }: MenuTriggerProps) {
  const context = useContext(MenuContext)
  return <Root {...props} ref={context?.setTrigger} dir={dir ?? context?.dir} className={cn(className)} render={(bindings, state) => (
    <Primitive {...bindings} as={as} asChild={asChild} data-slot={slot ?? 'menu-trigger'} data-state={state.open ? 'open' : 'closed'}>
      {children}
    </Primitive>
  )} />
}
