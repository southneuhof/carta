import '@southneuhof/loom-m3-core/web/styles.css'
import { type ReactNode } from 'react'
import { type HTMLAttributes, useRipple } from '../lib/parts'
export interface ComboboxTriggerProps extends HTMLAttributes<'button', 'children'> {
  children?: ReactNode
}

export function ComboboxTrigger({ children, ...props }: ComboboxTriggerProps) {
  useRipple()
  const { disabled, 'aria-label': ariaLabel = 'Show options', ...attributes } = props
  return (
    <ui-combobox-trigger data-loom-combobox-part="">
      <button
        {...attributes}
        type="button"
        data-slot="combobox-trigger"
        aria-label={ariaLabel}
        disabled={disabled}
      >
        <span data-slot="combobox-trigger-icon" aria-hidden="true">
          {children ?? (
            <>
              <svg
                data-slot="combobox-chevron"
                viewBox="0 0 24 24"
                width="24"
                height="24"
                fill="currentColor"
              >
                <path d="m6 9 6 6 6-6z" />
              </svg>
            </>
          )}
        </span>
      </button>
    </ui-combobox-trigger>
  )
}
