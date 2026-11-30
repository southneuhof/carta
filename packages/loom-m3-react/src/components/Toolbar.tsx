import { type ReactNode } from 'react'
import type { Orientation, ToolbarColor, ToolbarVariant } from '@southneuhof/loom-m3-core'
import { type HTMLAttributes, useRipple, useWebParts } from '../lib/parts'
export interface ToolbarProps extends HTMLAttributes<
  'div',
  'variant' | 'color' | 'orientation' | 'children' | 'action'
> {
  variant?: ToolbarVariant
  color?: ToolbarColor
  orientation?: Orientation

  children?: ReactNode
  action?: ReactNode
}

async function register() { await import('@ui-sdk/web/toolbar') }

export function Toolbar({ children, action, ...props }: ToolbarProps) {
  useRipple()
  useWebParts(register)
  const { variant = 'floating', color = 'standard', orientation = 'horizontal', ...attributes } = props
  return (
    <>
      {(() => {
        const toolbar = (
          <ui-toolbar
            orientation={orientation}
            {...attributes}
            data-slot="toolbar"
            data-variant={variant}
            data-color={color}
            data-orientation={orientation}
          >
            {children}
          </ui-toolbar>
        )

        return Boolean(action) ? (
          <div data-slot="toolbar-with-fab" data-orientation={orientation}>
            {toolbar}
            <div data-slot="toolbar-fab">{action}</div>
          </div>
        ) : (
          toolbar
        )
      })()}
    </>
  )
}
