import { cn } from '@southneuhof/loom-m3-core/tailwind'
import type { HTMLAttributes } from '../lib/attributes'

export type DialogFooterProps = HTMLAttributes<'div'>

export function DialogFooter({ className, ...props }: DialogFooterProps) {
  return <div data-slot="dialog-footer" {...props} className={cn(className)} />
}
