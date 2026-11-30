import { type ReactNode } from 'react'
import '@southneuhof/loom-m3-core/styles/web-hidden.css'
import './ComboboxCancel.css'
import { type HTMLAttributes, useRipple } from '../lib/parts'
export interface ComboboxCancelProps extends HTMLAttributes<'button', 'children'> {
  children?: ReactNode
}

export function ComboboxCancel({ children, ...props }: ComboboxCancelProps) {
  useRipple()
  const { disabled, 'aria-label': ariaLabel = 'Clear search', ...attributes } = props
  return (
    <ui-combobox-clear data-loom-combobox-cancel="">
      <button
        {...attributes}
        type="button"
        data-slot="combobox-cancel"
        data-loom-slot="combobox-cancel"
        aria-label={ariaLabel}
        disabled={disabled}
        data-loom-combobox-cancel=""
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
              data-loom-combobox-cancel=""
            >
              <path d="m6 6 12 12M18 6 6 18" data-loom-combobox-cancel="" />
            </svg>
          </>
        )}
      </button>
    </ui-combobox-clear>
  )
}
