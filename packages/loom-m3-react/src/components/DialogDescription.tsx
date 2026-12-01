import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { DialogDescription as Root } from '@ui-sdk/react/dialog'
import type { HTMLAttributes } from '../lib/attributes'
import { Primitive, type PrimitiveOptions } from '../lib/Primitive'

export type DialogDescriptionProps = HTMLAttributes<'p'> & PrimitiveOptions

export function DialogDescription({ as = 'p', asChild, className, children, 'data-slot': slot, ...props }: DialogDescriptionProps) {
  return (
    <Root {...props} className={cn(className)} render={bindings => (
      <Primitive {...bindings} as={as} asChild={asChild} data-slot={slot ?? 'dialog-description'}>{children}</Primitive>
    )} />
  )
}
