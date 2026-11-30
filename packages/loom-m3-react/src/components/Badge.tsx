import { type ReactNode } from 'react'
import { type HTMLAttributes } from '../lib/parts'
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

export function Badge({ children, ...props }: BadgeProps) {
  const { count, max = 999, label, showZero = false, dot = false, ...attributes } = props
  const hasContent =
    label !== undefined || Boolean(children) || (count !== undefined && (count !== 0 || showZero))
  return (
    <>
      {(dot || hasContent) && (
        <span {...attributes} data-slot="badge" data-variant={dot ? 'small' : 'large'}>
          {!dot && (label ?? children ?? <>{count !== undefined && (count > max ? `${max}+` : count)}</>)}
        </span>
      )}
    </>
  )
}
