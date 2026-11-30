import { useId, type ReactNode } from 'react'
import type { FieldVariant } from '@southneuhof/loom-m3-core'
import type { HTMLAttributes } from '../lib/parts'
import { SelectValue } from './SelectParts'

export interface SelectTriggerProps extends HTMLAttributes<'button', 'variant' | 'placeholder'> {
  variant?: FieldVariant
  placeholder?: string
  label?: string
  supportingText?: string
  errorText?: string
  error?: boolean
  trailing?: ReactNode
}

export function SelectTrigger({
  variant = 'outlined', placeholder, label, supportingText, errorText, error, trailing, children,
  id, 'aria-describedby': describedBy, 'aria-labelledby': labelledBy, 'aria-label': ariaLabel, ...attributes
}: SelectTriggerProps) {
  const generatedId = useId()
  const triggerId = id ?? generatedId
  const labelId = triggerId + '-label'
  const supportId = triggerId + '-support'
  const supporting = errorText || supportingText
  const invalid = Boolean(error || errorText || attributes['aria-invalid'])

  return (
    <div data-slot="select-field" data-variant={variant} data-floated={Boolean(placeholder) || undefined}
      data-invalid={invalid || undefined}>
      <div data-slot="select-trigger-container">
        {variant === 'outlined'
          ? <fieldset data-slot="select-outline" aria-hidden="true"><legend data-slot="select-notch">{label}</legend></fieldset>
          : <span data-slot="select-indicator" aria-hidden="true" />}
        {label && <label id={labelId} htmlFor={triggerId} data-slot="select-label-field">{label}</label>}
        <ui-select-trigger disabled={attributes.disabled}>
          <button
            {...attributes}
            id={triggerId}
            type="button"
            data-slot="select-trigger"
            aria-label={ariaLabel}
            aria-labelledby={labelledBy ?? (ariaLabel || !label ? undefined : labelId)}
            aria-invalid={invalid || undefined}
            aria-describedby={[describedBy, supporting && supportId].filter(Boolean).join(' ') || undefined}
          >
            {children ?? <SelectValue placeholder={placeholder} />}
            <span data-slot="select-trigger-icon" aria-hidden="true">
              {trailing ?? (
                <svg data-slot="select-chevron" width="24" height="24" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m6 9 6 6 6-6" />
                </svg>
              )}
            </span>
          </button>
        </ui-select-trigger>
      </div>
      {supporting && <div id={supportId} data-slot="select-supporting">{supporting}</div>}
    </div>
  )
}
