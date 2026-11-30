import { type ReactNode } from 'react'
import type { ListItemLines } from '@southneuhof/loom-m3-core'
import type { ActionAttributes } from '../lib/action-attributes'
import { useRipple } from '../lib/parts'
export interface ListItemProps extends Omit<ActionAttributes, 'value'> {
  as?: 'div' | 'li' | 'button' | 'a'
  lines?: ListItemLines
  variant?: 'standard' | 'segmented'
  interactive?: boolean
  selected?: boolean
  value?: string | number

  leading?: ReactNode
  overline?: ReactNode
  children?: ReactNode
  supporting?: ReactNode
  trailing?: ReactNode
}

export function ListItem({ leading, overline, children, supporting, trailing, ...props }: ListItemProps) {
  useRipple()
  const {
    href,
    as: Tag = href === undefined ? 'li' : 'a',
    lines = 1,
    variant = 'standard',
    interactive,
    selected,
    disabled,
    type = 'button',
    'aria-disabled': ariaDisabled,
    'aria-pressed': ariaPressed,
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
      aria-disabled={ariaDisabled ?? (Tag !== 'button' && disabled ? true : undefined)}
      aria-pressed={ariaPressed ?? (Tag === 'button' ? selected : undefined)}
      data-slot="list-item"
      data-lines={lines}
      data-variant={variant}
      data-interactive={interactive ? '' : undefined}
      data-selected={selected === undefined ? undefined : String(selected)}
      data-disabled={disabled ? '' : undefined}
    >
      {Boolean(leading) && <span data-slot="list-item-leading">{leading}</span>}
      <span data-slot="list-item-content">
        {Boolean(overline) && <span data-slot="list-item-overline">{overline}</span>}
        <span data-slot="list-item-headline">{children}</span>
        {Boolean(supporting) && <span data-slot="list-item-supporting">{supporting}</span>}
      </span>
      {Boolean(trailing) && <span data-slot="list-item-trailing">{trailing}</span>}
    </Tag>
  )
}
