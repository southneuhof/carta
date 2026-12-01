import { type ReactNode } from 'react'
import '@southneuhof/loom-m3-web/styles.css'
import type { Alignment, MenuLayout, MenuSurface, Side } from '@southneuhof/loom-m3-core/types'
import { type HTMLAttributes, useWebParts } from '../lib/parts'
export interface MenuContentProps extends HTMLAttributes<
  'div',
  | 'side'
  | 'align'
  | 'sideOffset'
  | 'alignOffset'
  | 'surface'
  | 'layout'
  | 'vibrant'
  | 'sub'
  | 'data-slot'
  | 'children'
> {
  side?: Side
  align?: Alignment
  sideOffset?: number
  alignOffset?: number
  surface?: MenuSurface
  layout?: MenuLayout
  vibrant?: boolean
  sub?: boolean
  'data-slot'?: string

  children?: ReactNode
}
async function register() {
  const { defineMenuViewport } = await import('@southneuhof/loom-m3-web/menu-viewport')
  defineMenuViewport()
}
export function MenuContent({ children, ...props }: MenuContentProps) {
  useWebParts(register)
  const {
    sub,
    'data-slot': dataSlot = sub ? 'menu-sub-content' : 'menu-content',
    sideOffset = 4,
    alignOffset,
    className,
    style,
    layout = 'standard',
    vibrant,
    surface = vibrant ? (layout === 'grouped' ? 'grouped-vibrant' : 'vibrant') : layout,
    ...attributes
  } = props
  const Tag = sub ? 'ui-menu-sub-content' : 'ui-menu-content'
  return (
    <Tag
      {...attributes}
      data-slot={dataSlot}
      data-loom-slot={dataSlot === 'menu-content' ? undefined : dataSlot}
      side-offset={sideOffset}
      align-offset={alignOffset}
      data-surface={surface}
      className="m3-menu-motion"
      data-menu-shadow=""
      hidden
    >
      <div data-menu-reveal="">
        <loom-menu-viewport data-slot="menu-viewport" data-menu-surface="" className={className} style={style}>
          {children}
        </loom-menu-viewport>
      </div>
    </Tag>
  )
}
