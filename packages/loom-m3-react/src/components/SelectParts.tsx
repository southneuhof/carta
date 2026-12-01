import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { SelectGroup as Group, SelectGroupLabel as GroupLabel, SelectSeparator as Separator, SelectValue as Value } from '@ui-sdk/react/select'
import { Primitive, type PrimitiveOptions } from '../lib/Primitive'
import type { HTMLAttributes } from '../lib/attributes'

type SelectPartProps = HTMLAttributes<'div'> & PrimitiveOptions

export function SelectGroup({ as, asChild, className, children, ...props }: SelectPartProps) {
  return <Group {...props} className={cn(className)} render={bindings => (
    <Primitive {...bindings} as={as} asChild={asChild} data-slot="select-group">{children}</Primitive>
  )} />
}

export function SelectLabel({ as, asChild, className, children, ...props }: SelectPartProps) {
  return <GroupLabel {...props} className={cn(className)} render={bindings => (
    <Primitive {...bindings} as={as} asChild={asChild} data-slot="select-label">{children}</Primitive>
  )} />
}

export function SelectSeparator({ as, asChild, className, children, ...props }: SelectPartProps) {
  return <Separator {...props} className={cn(className)} render={bindings => (
    <Primitive {...bindings} as={as} asChild={asChild} data-slot="select-separator">{children}</Primitive>
  )} />
}

export interface SelectValueProps extends HTMLAttributes<'span'>, PrimitiveOptions {
  placeholder?: string
}

export function SelectValue({ as = 'span', asChild, className, children, ...props }: SelectValueProps) {
  return <Value {...props} className={cn(className)} render={bindings => (
    <Primitive {...bindings} as={as} asChild={asChild} data-slot="select-value">{bindings.children}</Primitive>
  )}>{children}</Value>
}
