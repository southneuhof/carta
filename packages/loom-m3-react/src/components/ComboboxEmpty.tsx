import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { ComboboxEmpty as Root } from '@ui-sdk/react/combobox'
import { Primitive, type PrimitiveOptions } from '../lib/Primitive'
import type { HTMLAttributes } from '../lib/attributes'

export type ComboboxEmptyProps = HTMLAttributes<'div'> & PrimitiveOptions

export function ComboboxEmpty({ as, asChild, className, children = 'No options', ...props }: ComboboxEmptyProps) {
  return <Root {...props} className={cn(className)} data-slot="combobox-empty" render={bindings => (
    <Primitive {...bindings} as={as} asChild={asChild} data-slot="combobox-empty">{children}</Primitive>
  )}>{children}</Root>
}
