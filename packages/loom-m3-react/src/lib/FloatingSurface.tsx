import { cn } from '@southneuhof/loom-m3-core/tailwind'
import type { ClassValue } from '@southneuhof/loom-m3-core'
import type { HTMLAttributes } from './attributes'

export function FloatingSurface({ className, ...props }: HTMLAttributes<'div', 'className'> & { className?: ClassValue }) {
  return (
    <div data-menu-reveal="">
      <div {...props} className={cn(className)} data-menu-surface="" />
    </div>
  )
}
