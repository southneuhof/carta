import { cn } from '@southneuhof/loom-m3-core/tailwind'
import type { HTMLAttributes } from '../lib/attributes'

export type DialogHeaderProps = HTMLAttributes<'div'>

export function DialogHeader({ className, ...props }: DialogHeaderProps) {
  return <div data-slot="dialog-header" {...props} className={cn(className)} />
}
