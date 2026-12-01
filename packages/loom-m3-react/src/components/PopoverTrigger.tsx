import { useContext } from 'react'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { PopoverTrigger as Root } from '@ui-sdk/react/popover'
import { Primitive, type PrimitiveOptions } from '../lib/Primitive'
import type { HTMLAttributes } from '../lib/attributes'
import { PopoverContext } from './Popover'

export type PopoverTriggerProps = HTMLAttributes<'button'> & PrimitiveOptions

export function PopoverTrigger({ as = 'button', asChild, children, className, 'data-slot': slot, ...props }: PopoverTriggerProps) {
  const setTrigger = useContext(PopoverContext)?.setTrigger
  return <Root {...props} ref={setTrigger} className={cn(className)} render={(bindings, state) => (
    <Primitive {...bindings} as={as} asChild={asChild} data-slot={slot ?? 'popover-trigger'}
      data-state={state.open ? 'open' : 'closed'}>{children}</Primitive>
  )} />
}
