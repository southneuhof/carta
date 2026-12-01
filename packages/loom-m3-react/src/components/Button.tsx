import { useToggle } from '../lib/use-toggle'
import { type ReactNode } from 'react'
import type { ActionShape, ActionSize, ActionTone, ButtonVariant } from '@southneuhof/loom-m3-core'
import type { ActionAttributes } from '../lib/action-attributes'
import { useRipple } from '../lib/parts'
export interface ButtonProps extends ActionAttributes {
  as?: 'button' | 'a' | 'span'
  variant?: ButtonVariant
  size?: ActionSize
  shape?: ActionShape
  tone?: ActionTone
  toggle?: boolean
  selected?: boolean
  defaultSelected?: boolean
  onSelectedChange?: (selected: boolean) => void

  leading?: ReactNode
  children?: ReactNode
  trailing?: ReactNode
}
export function Button({ leading, children, trailing, ...props }: ButtonProps) {
  useRipple()
  const {
    href,
    as: Tag = href === undefined ? 'button' : 'a',
    variant = 'filled',
    size = 'sm',
    shape = 'round',
    tone = 'default',
    toggle,
    selected: controlledSelected,
    defaultSelected = false,
    commandFor,
    onSelectedChange,
    onClick,
    disabled,
    type = 'button',
    'aria-disabled': ariaDisabled,
    'aria-pressed': ariaPressed,
    role,
    ...attributes
  } = props
  const [toggled, changeSelected] = useToggle(controlledSelected, defaultSelected, onSelectedChange)
  const selected = toggle ? toggled : controlledSelected
  return (
    <Tag
      {...attributes}
      href={Tag === 'a' && !disabled ? href : undefined}
      type={Tag === 'button' ? type : undefined}
      disabled={Tag === 'button' && disabled}
      commandfor={commandFor}
      role={role ?? (Tag === 'a' && disabled ? 'link' : undefined)}
      aria-disabled={ariaDisabled ?? (Tag !== 'button' && disabled ? true : undefined)}
      aria-pressed={
        toggle && Tag === 'button'
          ? (selected ?? false)
          : (ariaPressed ?? (Tag === 'button' ? selected : undefined))
      }
      onClick={event => {
        onClick?.(event)
        if (!event.defaultPrevented && toggle && Tag === 'button' && !disabled) changeSelected()
      }}
      data-slot="button"
      data-m3-action="button"
      data-variant={variant}
      data-size={size}
      data-shape={shape}
      data-tone={tone}
      data-disabled={disabled ? '' : undefined}
      data-selected={toggle ? String(selected ?? false) : selected === undefined ? undefined : String(selected)}
    >
      {Boolean(leading) && (
        <span data-slot="button-icon" aria-hidden="true">
          {leading}
        </span>
      )}
      {children}
      {Boolean(trailing) && (
        <span data-slot="button-icon" aria-hidden="true">
          {trailing}
        </span>
      )}
    </Tag>
  )
}
