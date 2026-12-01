import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { ComboboxGroupLabel as Root } from '@ui-sdk/react/combobox'
import { Primitive, type PrimitiveOptions } from '../lib/Primitive'
import type { HTMLAttributes } from '../lib/attributes'

export type ComboboxLabelProps = HTMLAttributes<'div'> & PrimitiveOptions

export function ComboboxLabel({ as, asChild, className, children, ...props }: ComboboxLabelProps) {
  return <Root {...props} className={cn(className)} data-slot="combobox-label" render={bindings => (
    <Primitive {...bindings} as={as} asChild={asChild} data-slot="combobox-label">{children}</Primitive>
  )}>{children}</Root>
}
