import { type ReactNode } from 'react'
import '@southneuhof/loom-m3-core/web/styles.css'
import { type HTMLAttributes, useRipple } from '../lib/parts'
export interface ComboboxCancelProps extends HTMLAttributes<'button', 'children'> {
  children?: ReactNode
}

export function ComboboxCancel({ children, ...props }: ComboboxCancelProps) {
  useRipple()
  const { disabled, 'aria-label': ariaLabel = 'Clear search', ...attributes } = props
  return (
    <ui-combobox-clear data-loom-combobox-part="">
      <button
        {...attributes}
        type="button"
        data-slot="combobox-cancel"
        data-m3-action="combobox-cancel"
        aria-label={ariaLabel}
        disabled={disabled}
      >
        {children ?? (
          <>
            <svg
              data-slot="combobox-close"
              viewBox="0 0 24 24"
              width="20"
              height="20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </>
        )}
      </button>
    </ui-combobox-clear>
  )
}
