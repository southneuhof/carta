import { useToggle } from '../lib/use-toggle'
import { type ReactNode } from 'react'
import type {
  ActionShape,
  ActionSize,
  ActionTone,
  IconButtonVariant,
  IconButtonWidth,
} from '@southneuhof/loom-m3-core'
import type { ActionAttributes } from '../lib/action-attributes'
import './IconButton.css'
import { useRipple } from '../lib/parts'
export interface IconButtonProps extends ActionAttributes {
  as?: 'button' | 'a' | 'span'
  variant?: IconButtonVariant
  size?: ActionSize
  shape?: ActionShape
  tone?: ActionTone
  width?: IconButtonWidth
  toggle?: boolean
  selected?: boolean
  defaultSelected?: boolean
  onSelectedChange?: (selected: boolean) => void
  selectedIcon?: ReactNode
  ariaLabel?: string

  children?: ReactNode
}
export function IconButton({ children, selectedIcon, ...props }: IconButtonProps) {
  useRipple()
  const {
    href,
    as: Tag = href === undefined ? 'button' : 'a',
    variant = 'standard',
    size = 'sm',
    shape = 'round',
    tone = 'default',
    width = 'default',
    toggle,
    selected: controlledSelected,
    defaultSelected = false,
    onSelectedChange,
    onClick,
    disabled,
    type = 'button',
    ariaLabel,
    'aria-label': ariaLabelAttribute,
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
      role={role ?? (Tag === 'a' && disabled ? 'link' : undefined)}
      aria-label={ariaLabelAttribute ?? ariaLabel}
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
      data-slot="icon-button"
      data-variant={variant}
      data-size={size}
      data-shape={shape}
      data-tone={tone}
      data-width={width}
      data-disabled={disabled ? '' : undefined}
      data-selected={toggle ? String(selected ?? false) : selected === undefined ? undefined : String(selected)}
      data-loom-icon-button=""
    >
      {toggle && Boolean(selected) ? (
        <>
          <span data-slot="icon-button-icon" data-action-default="" aria-hidden="true" data-loom-icon-button="">
            {children}
          </span>
          <span
            data-slot="icon-button-icon"
            data-action-selected=""
            aria-hidden="true"
            data-loom-icon-button=""
          >
            {selectedIcon}
          </span>
        </>
      ) : (
        <span data-slot="icon-button-icon" aria-hidden="true" data-loom-icon-button="">
          {children}
        </span>
      )}
    </Tag>
  )
}
