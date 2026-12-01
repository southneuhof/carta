import { useContext, type ReactNode } from 'react'
import type { ChipVariant } from '@southneuhof/loom-m3-core'
import type { ActionAttributes } from '../lib/action-attributes'
import { ChipField, type ChipFieldProps } from './_internal/ChipField'
import { ChipSelectionContext } from './ChipGroup'
import { useRipple } from '../lib/parts'
export interface ChipProps extends ActionAttributes {
  as?: 'button' | 'span' | 'a'
  variant?: ChipVariant
  selected?: boolean
  elevated?: boolean
  removable?: boolean
  onRemove?: ChipFieldProps['onRemove']

  selectedIcon?: ReactNode
  leading?: ReactNode
  children?: ReactNode
  trailing?: ReactNode
  removeIcon?: ReactNode
}

export function Chip({ selectedIcon, leading, children, trailing, removeIcon, ...props }: ChipProps) {
  useRipple()
  const {
    href,
    as: Tag = href === undefined ? 'button' : 'a',
    variant = 'assist',
    selected: selectedProp,
    onRemove,
    onClick,
    elevated,
    removable,
    className,
    disabled,
    type = 'button',
    'aria-disabled': ariaDisabled,
    'aria-pressed': ariaPressed,
    role,
    ...attributes
  } = props
  const group = useContext(ChipSelectionContext)
  const value = typeof attributes.value === 'string' ? attributes.value : undefined
  const selected = selectedProp ?? (value === undefined ? undefined : group?.has(value))
  const showCheck = variant === 'filter' && selected
  return (
    <ChipField
      removable={removable}
      className={className}
      disabled={disabled}
      aria-disabled={ariaDisabled}
      removeIcon={removeIcon}
      onRemove={onRemove}
    >
      <Tag
        {...attributes}
        className={removable ? undefined : className}
        href={Tag === 'a' && !disabled ? href : undefined}
        type={Tag === 'button' ? type : undefined}
        disabled={Tag === 'button' && disabled}
        role={role ?? (Tag === 'a' && disabled ? 'link' : undefined)}
        aria-disabled={ariaDisabled ?? (Tag !== 'button' && disabled ? true : undefined)}
        aria-pressed={ariaPressed ?? (Tag === 'button' ? selected : undefined)}
        onClick={event => {
          onClick?.(event)
          if (!disabled && !event.defaultPrevented && value !== undefined) group?.toggle(value)
        }}
        data-slot="chip"
        data-variant={variant}
        data-selected={selected === undefined ? undefined : String(selected)}
        data-elevated={elevated ? '' : undefined}
        data-disabled={disabled ? '' : undefined}
      >
        {showCheck ? (
          <span data-slot="chip-selected-icon" aria-hidden="true">
            {selectedIcon ?? (
              <>
                <svg
                  viewBox="0 0 24 24"
                  width="18"
                  height="18"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m5 12 4 4L19 6" />
                </svg>
              </>
            )}
          </span>
        ) : (
          Boolean(leading) && (
            <span data-slot="chip-leading" aria-hidden="true">
              {leading}
            </span>
          )
        )}
        <span data-slot="chip-label">{children}</span>
        {Boolean(trailing) && (
          <span data-slot="chip-trailing" aria-hidden="true">
            {trailing}
          </span>
        )}
      </Tag>
    </ChipField>
  )
}
