import type { ReactNode } from 'react'
import type { Orientation, ToolbarColor, ToolbarVariant } from '@southneuhof/loom-m3-core'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { Toolbar as SdkToolbar } from '@ui-sdk/react/toolbar'
import { Primitive, type PrimitiveOptions } from '../lib/Primitive'
import type { HTMLAttributes } from '../lib/attributes'

export interface ToolbarProps extends HTMLAttributes<'div'>, PrimitiveOptions {
  variant?: ToolbarVariant
  color?: ToolbarColor
  orientation?: Orientation
  loop?: boolean
  action?: ReactNode
}

export function Toolbar({
  action, variant = 'floating', color = 'standard', orientation = 'horizontal', loop = true,
  as, asChild, className, ...props
}: ToolbarProps) {
  const toolbar = (
    <SdkToolbar
      {...props}
      orientation={orientation}
      loop={loop}
      data-slot="toolbar"
      data-variant={variant}
      data-color={color}
      className={cn(className)}
      render={bindings => <Primitive {...bindings} as={as} asChild={asChild} />}
    />
  )

  return action != null ? (
    <div data-slot="toolbar-with-fab" data-orientation={orientation}>
      {toolbar}
      <div data-slot="toolbar-fab">{action}</div>
    </div>
  ) : toolbar
}
