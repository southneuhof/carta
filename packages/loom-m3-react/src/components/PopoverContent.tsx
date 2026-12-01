import { type ReactNode } from 'react'
import '@southneuhof/loom-m3-core/web/styles.css'
import type { Alignment, Side } from '@southneuhof/loom-m3-core/types'
import { type HTMLAttributes, useWebParts } from '../lib/parts'
export interface PopoverContentProps extends HTMLAttributes<
  'div',
  'side' | 'align' | 'sideOffset' | 'alignOffset' | 'children'
> {
  side?: Side
  align?: Alignment
  sideOffset?: number
  alignOffset?: number

  children?: ReactNode
}

async function register() {
  await import('@southneuhof/loom-m3-core/dom/menu-viewport.ts')
}

export function PopoverContent({ children, ...props }: PopoverContentProps) {
  useWebParts(register)
  const { sideOffset = 4, alignOffset, className, style, ...attributes } = props
  return (
    <ui-popover-content
      {...attributes}
      data-slot="popover-content"
      side-offset={sideOffset}
      align-offset={alignOffset}
      data-menu-shadow=""
      hidden
    >
      <div data-menu-reveal="">
        <loom-menu-viewport data-menu-surface="" className={className} style={style}>
          {children}
        </loom-menu-viewport>
      </div>
    </ui-popover-content>
  )
}
