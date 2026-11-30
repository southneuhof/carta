import { type ReactNode } from 'react'
import '@southneuhof/loom-m3-core/styles/web-hidden.css'
import type { Alignment, Side } from '@southneuhof/loom-m3-core/types'
import { type HTMLAttributes } from '../lib/parts'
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

export function PopoverContent({ children, ...props }: PopoverContentProps) {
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
        <div data-menu-surface="" className={className} style={style}>
          {children}
        </div>
      </div>
    </ui-popover-content>
  )
}
