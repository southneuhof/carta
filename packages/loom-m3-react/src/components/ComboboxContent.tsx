import { type ReactNode } from 'react'
import '@southneuhof/loom-m3-web/styles.css'
import type { Alignment, MenuLayout, Side } from '@southneuhof/loom-m3-core'
import { type HTMLAttributes, useWebParts } from '../lib/parts'
export interface ComboboxContentProps extends HTMLAttributes<
  'div',
  'layout' | 'vibrant' | 'matchWidth' | 'side' | 'align' | 'sideOffset' | 'alignOffset' | 'anchor' | 'children'
> {
  layout?: MenuLayout
  vibrant?: boolean
  matchWidth?: boolean
  side?: Side
  align?: Alignment
  sideOffset?: number
  alignOffset?: number
  anchor?: string

  children?: ReactNode
}
async function register() {
  const { defineMenuViewport } = await import('@southneuhof/loom-m3-web/menu-viewport')
  defineMenuViewport()
}
export function ComboboxContent({ children, ...props }: ComboboxContentProps) {
  useWebParts(register)
  const {
    layout = 'standard',
    vibrant,
    matchWidth = true,
    sideOffset = 4,
    alignOffset,
    className,
    style,
    ...attributes
  } = props
  const surface = vibrant ? (layout === 'grouped' ? 'grouped-vibrant' : 'vibrant') : layout
  return (
    <ui-combobox-content
      {...attributes}
      data-slot="combobox-content"
      className="m3-menu-motion"
      side-offset={sideOffset}
      align-offset={alignOffset}
      data-surface={surface}
      data-match-width={String(matchWidth)}
      data-menu-shadow=""
      hidden
    >
      <div data-menu-reveal="">
        <loom-menu-viewport data-menu-surface="" className={className} style={style}>
          <ui-combobox-list data-slot="combobox-viewport" data-loom-slot="combobox-viewport">
            {children}
          </ui-combobox-list>
        </loom-menu-viewport>
      </div>
    </ui-combobox-content>
  )
}
