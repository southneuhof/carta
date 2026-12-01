import { type ReactNode } from 'react'
import type { FabColor, FabSize } from '@southneuhof/loom-m3-core'
import type { ActionAttributes } from '../lib/action-attributes'
import { useRipple } from '../lib/parts'
export interface FabProps extends ActionAttributes {
  as?: 'button' | 'a' | 'span'
  size?: FabSize
  color?: FabColor
  lowered?: boolean
  extended?: boolean
  ariaLabel?: string

  icon?: ReactNode
  children?: ReactNode
  label?: ReactNode
}

export function Fab({ icon, children, label, ...props }: FabProps) {
  useRipple()
  const {
    href,
    as: Tag = href === undefined ? 'button' : 'a',
    size = 'md',
    color = 'primary',
    lowered,
    extended = Boolean(label),
    disabled,
    type = 'button',
    ariaLabel,
    'aria-label': ariaLabelAttribute,
    'aria-disabled': ariaDisabled,
    role,
    ...attributes
  } = props
  return (
    <Tag
      {...attributes}
      href={Tag === 'a' && !disabled ? href : undefined}
      type={Tag === 'button' ? type : undefined}
      disabled={Tag === 'button' && disabled}
      role={role ?? (Tag === 'a' && disabled ? 'link' : undefined)}
      aria-label={ariaLabelAttribute ?? ariaLabel}
      aria-disabled={ariaDisabled ?? (Tag !== 'button' && disabled ? true : undefined)}
      data-slot="fab"
      data-m3-action="fab"
      data-size={size}
      data-color={color}
      data-lowered={lowered ? '' : undefined}
      data-extended={extended ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
    >
      {icon}
      {children}
      {extended && label}
    </Tag>
  )
}
