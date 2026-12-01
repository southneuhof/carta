import { useContext } from 'react'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { MenuGroupLabel as Root } from '@ui-sdk/react/menu'
import { Primitive, type PrimitiveOptions } from '../lib/Primitive'
import type { HTMLAttributes } from '../lib/attributes'
import { InMenuGroup } from './MenuGroup'

export type MenuLabelProps = HTMLAttributes<'div'> & PrimitiveOptions

export function MenuLabel({ as, asChild, children, className, 'data-slot': slot = 'menu-label', ...props }: MenuLabelProps) {
  const grouped = useContext(InMenuGroup)
  const render = (bindings: Record<string, unknown>) => (
    <Primitive {...bindings} as={as} asChild={asChild} data-slot={slot} className={cn(className)}>{children}</Primitive>
  )
  return grouped ? <Root {...props} render={render} /> : render(props)
}
