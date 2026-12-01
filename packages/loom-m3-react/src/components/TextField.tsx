import { useId, useState, type ReactNode } from 'react'
import type { FieldVariant } from '@southneuhof/loom-m3-core'
import { formatFieldCounter, resolveFieldState } from '@southneuhof/loom-m3-core/contracts'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import type { HTMLAttributes } from '../lib/attributes'
import { useValue } from '../lib/useValue'
export interface TextFieldProps extends HTMLAttributes<
  'input',
  | 'variant'
  | 'label'
  | 'supportingText'
  | 'errorText'
  | 'error'
  | 'prefix'
  | 'suffix'
  | 'inputClass'
  | 'showCounter'
  | 'maxLength'
  | 'leading'
  | 'trailing'
> {
  variant?: FieldVariant
  label?: string
  supportingText?: string
  errorText?: string
  error?: boolean
  prefix?: string
  suffix?: string
  inputClass?: string
  showCounter?: boolean
  maxLength?: number
  onValueChange?: (value: string) => void

  leading?: ReactNode
  trailing?: ReactNode
}
export function TextField({
  leading, trailing, variant = 'outlined', label, supportingText, errorText, error, prefix, suffix,
  type = 'text', id, className, inputClass, showCounter, maxLength, placeholder, disabled, value, defaultValue,
  onChange, onValueChange, onFocus, onBlur, 'aria-invalid': ariaInvalid, 'aria-describedby': ariaDescribedBy, ...props
}: TextFieldProps) {
  const uid = useId()
  const inputId = id ?? `text-field-${uid}`
  const supportingId = `text-field-${uid}-supporting`
  const [focused, setFocused] = useState(false)
  const [current, setValue] = useValue(value === undefined ? undefined : String(value), String(defaultValue ?? ''), onValueChange)
  const field = resolveFieldState({
    supportingText, errorText, error, ariaInvalid, ariaDescribedBy, supportingId, placeholder,
    value: current, focused, prefix,
  })

  return (
    <div
      className={cn(className)}
      data-slot="text-field"
      data-variant={variant}
      data-disabled={disabled || undefined}
      data-invalid={field.invalid || undefined}
      data-focused={focused || undefined}
      data-floated={field.floated || undefined}
    >
      <div data-slot="text-field-container">
        {variant === 'outlined' ? (
          <fieldset data-slot="text-field-outline" aria-hidden="true">
            <legend data-slot="text-field-notch">{label}</legend>
          </fieldset>
        ) : <span data-slot="text-field-indicator" aria-hidden="true" />}
        {label && <label htmlFor={inputId} data-slot="text-field-label">{label}</label>}
        {leading != null && <span data-slot="text-field-leading">{leading}</span>}
        <div data-slot="text-field-content">
          {prefix && <span data-slot="text-field-prefix">{prefix}</span>}
          <input
            {...props}
            id={inputId}
            type={type}
            disabled={disabled}
            value={value}
            defaultValue={defaultValue}
            maxLength={maxLength}
            placeholder={placeholder}
            className={cn(inputClass)}
            data-slot="text-field-input"
            aria-invalid={field.ariaInvalid}
            aria-describedby={field.describedBy}
            onChange={event => {
              const next = event.currentTarget.value
              onChange?.(event)
              setValue(next)
            }}
            onFocus={event => {
              setFocused(true)
              onFocus?.(event)
            }}
            onBlur={event => {
              setFocused(false)
              onBlur?.(event)
            }}
          />
          {suffix && <span data-slot="text-field-suffix" style={label && !field.floated ? { display: 'none' } : undefined}>{suffix}</span>}
        </div>
        {trailing != null && <span data-slot="text-field-trailing">{trailing}</span>}
      </div>
      {(field.supporting || (showCounter && maxLength !== undefined)) && (
        <div data-slot="text-field-supporting-row">
          {field.supporting && <span id={supportingId} data-slot="text-field-supporting">{field.supporting}</span>}
          {showCounter && maxLength !== undefined && (
            <span data-slot="text-field-counter">{formatFieldCounter(current.length, maxLength, '/')}</span>
          )}
        </div>
      )}
    </div>
  )
}
