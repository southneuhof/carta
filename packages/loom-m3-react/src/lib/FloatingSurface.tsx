import { cn } from '@southneuhof/loom-m3-core/tailwind'
import type { HTMLAttributes } from './attributes'

export function FloatingSurface({ className, ...props }: HTMLAttributes<'div'>) {
  return (
    <div data-menu-reveal="">
      <div {...props} className={cn(className)} data-menu-surface="" />
    </div>
  )
}
