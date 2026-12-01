import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { DialogClose as Root } from '@ui-sdk/react/dialog'
import type { HTMLAttributes } from '../lib/attributes'
import { Primitive, type PrimitiveOptions } from '../lib/Primitive'
import { useRipple } from '../lib/useRipple'

export type DialogCloseProps = HTMLAttributes<'button', 'value'> & PrimitiveOptions & {
  value?: string
  ariaLabel?: string
}

export function DialogClose({ as = 'button', asChild, className, children, ariaLabel, 'data-slot': slot, ...props }: DialogCloseProps) {
  useRipple()
  return (
    <Root {...props} aria-label={ariaLabel ?? props['aria-label']} className={cn(className)} render={bindings => (
      <Primitive {...bindings} as={as} asChild={asChild} data-slot={slot ?? 'dialog-close'}>{children}</Primitive>
    )} />
  )
}
