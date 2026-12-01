import type { DividerInset, Orientation } from '@southneuhof/loom-m3-core'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { Separator } from '@ui-sdk/react/separator'
import { Primitive, type PrimitiveOptions } from '../lib/Primitive'
import type { HTMLAttributes } from '../lib/attributes'

export interface DividerProps extends HTMLAttributes<'div'>, PrimitiveOptions {
  orientation?: Orientation
  inset?: DividerInset
  decorative?: boolean
}

export function Divider({
  orientation = 'horizontal', inset = 'none', decorative = true, as, asChild, className, ...props
}: DividerProps) {
  return (
    <Separator
      {...props}
      orientation={orientation}
      decorative={decorative}
      className={cn(className)}
      render={bindings => (
        <Primitive
          {...bindings}
          aria-orientation={!decorative && orientation === 'vertical' ? orientation : undefined}
          as={as}
          asChild={asChild}
          data-slot="divider"
          data-inset={inset}
        />
      )}
    />
  )
}
