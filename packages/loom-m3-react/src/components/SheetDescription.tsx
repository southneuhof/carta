import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { DialogDescription as Root } from '@ui-sdk/react/dialog'
import type { HTMLAttributes } from '../lib/attributes'
import { Primitive, type PrimitiveOptions } from '../lib/Primitive'

export type SheetDescriptionProps = HTMLAttributes<'p'> & PrimitiveOptions

export function SheetDescription({ as = 'p', asChild, className, children, 'data-slot': slot, ...props }: SheetDescriptionProps) {
  return (
    <Root {...props} className={cn(className)} render={bindings => (
      <Primitive {...bindings} as={as} asChild={asChild} data-slot={slot ?? 'sheet-description'}>{children}</Primitive>
    )} />
  )
}
