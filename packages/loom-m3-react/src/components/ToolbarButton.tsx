import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { ToolbarButton as SdkToolbarButton } from '@ui-sdk/react/toolbar'
import { Primitive, type PrimitiveOptions } from '../lib/Primitive'
import type { HTMLAttributes } from '../lib/attributes'
import { useRipple } from '../lib/useRipple'

export interface ToolbarButtonProps extends HTMLAttributes<'button'>, PrimitiveOptions {}

export function ToolbarButton({ as = 'button', asChild, className, ...props }: ToolbarButtonProps) {
  useRipple()
  return (
    <SdkToolbarButton {...props} className={cn(className)}
      render={bindings => <Primitive {...bindings} as={as} asChild={asChild} data-slot="toolbar-button" />}
    />
  )
}
