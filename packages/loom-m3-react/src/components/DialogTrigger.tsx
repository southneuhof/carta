import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { DialogTrigger as Root } from '@ui-sdk/react/dialog'
import type { HTMLAttributes } from '../lib/attributes'
import { Primitive, type PrimitiveOptions } from '../lib/Primitive'

export type DialogTriggerProps = HTMLAttributes<'button'> & PrimitiveOptions

export function DialogTrigger({ as = 'button', asChild, className, children, 'data-slot': slot, ...props }: DialogTriggerProps) {
  return (
    <Root {...props} className={cn(className)} render={bindings => (
      <Primitive {...bindings} as={as} asChild={asChild} data-slot={slot ?? 'dialog-trigger'}>{children}</Primitive>
    )} />
  )
}
