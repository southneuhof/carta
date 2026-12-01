import { useState, type MouseEvent, type ReactNode } from 'react'
import type { ActionAttributes } from '../../lib/action-attributes'

export interface ChipFieldProps extends Pick<ActionAttributes, 'className' | 'disabled' | 'aria-disabled'> {
  removable?: boolean
  onRemove?: (event: MouseEvent<HTMLButtonElement>) => void
  children?: ReactNode
  removeIcon?: ReactNode
}

export function ChipField({
  children, removeIcon, removable, disabled, 'aria-disabled': ariaDisabled, className, onRemove,
}: ChipFieldProps) {
  const [removed, setRemoved] = useState(false)
  if (!removable) return children
  if (removed) return null

  return (
    <div data-slot="chip-field" className={className}>
      {children}
      <button
        type="button"
        data-slot="chip-remove"
        aria-label="Remove"
        disabled={disabled}
        aria-disabled={ariaDisabled}
        onClick={event => {
          if (disabled || ariaDisabled === true || ariaDisabled === 'true') return
          onRemove?.(event)
          if (!event.defaultPrevented) setRemoved(true)
        }}
      >
        {removeIcon ?? (
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2"
            strokeLinecap="round" aria-hidden="true">
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        )}
      </button>
    </div>
  )
}
