import { useContext, type ReactNode } from 'react'
import type { Alignment, Side, TooltipVariant } from '@southneuhof/loom-m3-core'
import { TOOLTIP_SIDE_OFFSET } from '@southneuhof/loom-m3-core/contracts'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { TooltipContent as Content } from '@ui-sdk/react/tooltip'
import type { HTMLAttributes } from '../lib/attributes'
import { TooltipContext } from './Tooltip'
import { TooltipPolicy } from './TooltipProvider'

export interface TooltipContentProps extends HTMLAttributes<'div', 'title'> {
  side?: Side
  align?: Alignment
  sideOffset?: number
  alignOffset?: number
  collisionPadding?: number | Partial<Record<Side, number>>
  arrowPadding?: number
  variant?: TooltipVariant
  ariaLabel?: string
  title?: ReactNode
  actions?: ReactNode
}

export function TooltipContent({
  side, align, sideOffset, alignOffset, collisionPadding, arrowPadding, variant, ariaLabel, className,
  title, actions, children, ...props
}: TooltipContentProps) {
  const defaults = useContext(TooltipPolicy)?.props.content
  const tooltip = useContext(TooltipContext)
  const kind = variant ?? defaults?.variant ?? 'plain'
  const padding = collisionPadding ?? defaults?.collisionPadding

  return (
    <Content data-slot="tooltip-content" {...props} anchor={tooltip?.reference} data-state={tooltip?.state}
      side={side ?? defaults?.side ?? 'top'} align={align ?? defaults?.align}
      sideOffset={sideOffset ?? defaults?.sideOffset ?? TOOLTIP_SIDE_OFFSET} alignOffset={alignOffset ?? defaults?.alignOffset}
      collisionPadding={typeof padding === 'object' ? Math.max(0, ...Object.values(padding)) : padding}
      arrowPadding={arrowPadding ?? defaults?.arrowPadding} aria-label={ariaLabel ?? props['aria-label'] ?? defaults?.ariaLabel}
      className={cn(defaults?.className, className)} data-variant={kind}>
      {kind === 'rich' ? <>
        {title != null && <div data-slot="tooltip-title">{title}</div>}
        <div data-slot="tooltip-body">{children}</div>
        {actions != null && <div data-slot="tooltip-actions">{actions}</div>}
      </> : children}
    </Content>
  )
}
