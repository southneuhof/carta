import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { ComboboxItemIndicator as Root } from '@ui-sdk/react/combobox'
import { Primitive, type PrimitiveOptions } from '../lib/Primitive'
import type { HTMLAttributes } from '../lib/attributes'

export interface ComboboxItemIndicatorProps extends HTMLAttributes<'span'>, PrimitiveOptions {
  forceMount?: boolean
}

export function ComboboxItemIndicator({ as = 'span', asChild, forceMount, className, children, ...props }: ComboboxItemIndicatorProps) {
  return <Root {...props} keepMounted={forceMount} data-slot="combobox-item-indicator" aria-hidden="true"
    className={cn(className)} render={bindings => <Primitive {...bindings} as={as} asChild={asChild}>{children}</Primitive>} />
}
