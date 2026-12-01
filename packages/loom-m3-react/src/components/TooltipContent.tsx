import { type ReactNode } from 'react'
import '@southneuhof/loom-m3-core/web/styles.css'
import type { Alignment, Side, TooltipVariant } from '@southneuhof/loom-m3-core/types'
import { type HTMLAttributes } from '../lib/parts'
export interface TooltipContentProps extends HTMLAttributes<
  'div',
  'side' | 'align' | 'sideOffset' | 'alignOffset' | 'variant' | 'title' | 'children' | 'actions'
> {
  side?: Side
  align?: Alignment
  sideOffset?: number
  alignOffset?: number
  variant?: TooltipVariant

  title?: ReactNode
  children?: ReactNode
  actions?: ReactNode
}

export function TooltipContent({ title, children, actions, ...props }: TooltipContentProps) {
  const { sideOffset = 4, alignOffset, variant = 'plain', className, style, ...attributes } = props
  return (
    <ui-tooltip-content
      {...attributes}
      data-slot="tooltip-content"
      side-offset={sideOffset}
      align-offset={alignOffset}
      data-variant={variant}
      className={className}
      style={style}
      hidden
    >
      {Boolean(title) && <div data-slot="tooltip-title">{title}</div>}
      <div data-slot="tooltip-body">{children}</div>
      {Boolean(actions) && <div data-slot="tooltip-actions">{actions}</div>}
    </ui-tooltip-content>
  )
}
