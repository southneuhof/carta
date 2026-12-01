import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { ComboboxGroup as Root } from '@ui-sdk/react/combobox'
import { Primitive, type PrimitiveOptions } from '../lib/Primitive'
import type { HTMLAttributes } from '../lib/attributes'

export type ComboboxGroupProps = HTMLAttributes<'div'> & PrimitiveOptions

export function ComboboxGroup({ as, asChild, className, children, ...props }: ComboboxGroupProps) {
  return <Root {...props} className={cn(className)} data-slot="combobox-group" render={bindings => (
    <Primitive {...bindings} as={as} asChild={asChild} data-slot="combobox-group">{children}</Primitive>
  )}>{children}</Root>
}
