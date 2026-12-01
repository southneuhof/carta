import { type ReactNode } from 'react'
import '@southneuhof/loom-m3-web/styles.css'
import type { Alignment, MenuSurface, Side } from '@southneuhof/loom-m3-core/types'
import { type HTMLAttributes, useWebParts } from '../lib/parts'
export interface SelectContentProps extends HTMLAttributes<
  'div',
  'side' | 'align' | 'sideOffset' | 'alignOffset' | 'surface' | 'children'
> {
  side?: Side
  align?: Alignment
  sideOffset?: number
  alignOffset?: number
  surface?: MenuSurface

  children?: ReactNode
}
async function register() {
  const { defineMenuViewport } = await import('@southneuhof/loom-m3-web/menu-viewport')
  defineMenuViewport()
}
export function SelectContent({ children, ...props }: SelectContentProps) {
  useWebParts(register)
  const { sideOffset = 4, alignOffset, className, style, surface = 'standard', ...attributes } = props
  return (
    <ui-select-content
      {...attributes}
      data-slot="select-content"
      side-offset={sideOffset}
      align-offset={alignOffset}
      data-surface={surface}
      className="m3-menu-motion"
      data-menu-shadow=""
      hidden
    >
      <div data-menu-reveal="">
        <loom-menu-viewport
          data-slot="select-viewport"
          data-menu-surface=""
          className={className}
          style={style}
        >
          {children}
        </loom-menu-viewport>
      </div>
    </ui-select-content>
  )
}
