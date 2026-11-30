import { type ReactNode } from 'react'
import type { CardVariant } from '@southneuhof/loom-m3-core'
import { type PolymorphicAttributes, useRipple } from '../lib/parts'
export interface CardProps extends PolymorphicAttributes<
  'a',
  'as' | 'variant' | 'interactive' | 'disabled' | 'header' | 'children' | 'footer'
> {
  as?: 'div' | 'a' | 'article' | 'section'
  variant?: CardVariant
  interactive?: boolean
  disabled?: boolean

  header?: ReactNode
  children?: ReactNode
  footer?: ReactNode
}

export function Card({ header, children, footer, ...props }: CardProps) {
  useRipple()
  const {
    href,
    as: Tag = href === undefined ? 'div' : 'a',
    variant = 'filled',
    interactive,
    disabled,
    'aria-disabled': ariaDisabled,
    role,
    ...attributes
  } = props
  return (
    <Tag
      {...attributes}
      href={Tag === 'a' && !disabled ? href : undefined}
      role={role ?? (Tag === 'a' && disabled ? 'link' : undefined)}
      aria-disabled={ariaDisabled ?? (disabled ? true : undefined)}
      data-slot="card"
      data-variant={variant}
      data-interactive={interactive ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
    >
      {Boolean(header) && <div data-slot="card-header">{header}</div>}
      {children}
      {Boolean(footer) && <div data-slot="card-footer">{footer}</div>}
    </Tag>
  )
}
