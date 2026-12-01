import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { DialogTitle as Root } from '@ui-sdk/react/dialog'
import type { HTMLAttributes } from '../lib/attributes'
import { Primitive, type PrimitiveOptions } from '../lib/Primitive'

export type DialogTitleProps = HTMLAttributes<'h2'> & PrimitiveOptions

export function DialogTitle({ as = 'h2', asChild, className, children, 'data-slot': slot, ...props }: DialogTitleProps) {
  return (
    <Root {...props} className={cn(className)} render={bindings => (
      <Primitive {...bindings} as={as} asChild={asChild} data-slot={slot ?? 'dialog-title'}>{children}</Primitive>
    )} />
  )
}
