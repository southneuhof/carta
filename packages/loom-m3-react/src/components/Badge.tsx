import { resolveBadgeState } from '@southneuhof/loom-m3-core/contracts'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { type ReactNode } from 'react'
import { type HTMLAttributes } from '../lib/attributes'
export interface BadgeProps extends HTMLAttributes<
  'span',
  'count' | 'max' | 'label' | 'showZero' | 'dot' | 'children'
> {
  count?: number
  max?: number
  label?: string
  showZero?: boolean
  dot?: boolean

  children?: ReactNode
}

export function Badge({ children, count, max, label, showZero, dot, className, ...props }: BadgeProps) {
  const badge = resolveBadgeState({ count, max, label, showZero, dot, hasContent: children != null })
  if (badge.kind === 'hidden') return null
  return (
    <span {...props} className={cn(className)} data-slot="badge" data-variant={badge.kind === 'dot' ? 'small' : 'large'}>
      {badge.kind === 'slot' ? children : badge.kind === 'dot' ? undefined : badge.text}
    </span>
  )
}
