import { cn } from '@southneuhof/loom-m3-core/tailwind'
import type { HTMLAttributes } from '../lib/attributes'

export type SheetFooterProps = HTMLAttributes<'div'>

export function SheetFooter({ className, ...props }: SheetFooterProps) {
  return <div data-slot="sheet-footer" {...props} className={cn(className)} />
}
