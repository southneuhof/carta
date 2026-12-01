import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { MenuSeparator as Root } from '@ui-sdk/react/menu'
import { Primitive, type PrimitiveOptions } from '../lib/Primitive'
import type { HTMLAttributes } from '../lib/attributes'

export type MenuSeparatorProps = HTMLAttributes<'div'> & PrimitiveOptions

export function MenuSeparator({ as, asChild, className, children, 'data-slot': slot = 'menu-separator', ...props }: MenuSeparatorProps) {
  return <Root {...props} className={cn(className)} render={bindings => (
    <Primitive {...bindings} as={as} asChild={asChild} data-slot={slot}>{children}</Primitive>
  )} />
}
