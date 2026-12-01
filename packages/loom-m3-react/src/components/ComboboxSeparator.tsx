import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { ComboboxSeparator as Root } from '@ui-sdk/react/combobox'
import { Primitive, type PrimitiveOptions } from '../lib/Primitive'
import type { HTMLAttributes } from '../lib/attributes'

export type ComboboxSeparatorProps = HTMLAttributes<'div'> & PrimitiveOptions

export function ComboboxSeparator({ as, asChild, className, children, ...props }: ComboboxSeparatorProps) {
  return <Root {...props} className={cn(className)} data-slot="combobox-separator" render={bindings => (
    <Primitive {...bindings} as={as} asChild={asChild} data-slot="combobox-separator">{children}</Primitive>
  )}>{children}</Root>
}
