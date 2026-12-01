import { cn } from '@southneuhof/loom-m3-core/tailwind'
import type { HTMLAttributes } from '../lib/attributes'

export type SheetHeaderProps = HTMLAttributes<'div'>

export function SheetHeader({ className, ...props }: SheetHeaderProps) {
  return <div data-slot="sheet-header" {...props} className={cn(className)} />
}
