import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type { FieldVariant } from '@southneuhof/loom-m3-core'
import { resizeTextarea } from '@southneuhof/loom-m3-core/dom/textarea'
import { formatFieldCounter, resolveFieldState } from '@southneuhof/loom-m3-core/contracts'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import type { HTMLAttributes } from '../lib/attributes'
import { useValue } from '../lib/useValue'
export interface TextareaProps extends HTMLAttributes<
  'textarea',
  'variant' | 'value' | 'label' | 'supportingText' | 'errorText' | 'error' | 'inputClass' | 'trailing'
> {
  variant?: FieldVariant
  value?: string
  label?: string
  supportingText?: string
  errorText?: string
  error?: boolean
  inputClass?: string
  showCounter?: boolean
  autoResize?: boolean
  modelValue?: string
  onValueChange?: (value: string) => void

  trailing?: ReactNode
}

export function Textarea({
  trailing, variant = 'outlined', value, defaultValue, modelValue, onValueChange, onChange, maxLength, showCounter,
  autoResize, label, supportingText, errorText, error, rows = 3, id, className, inputClass, placeholder,
  disabled, onFocus, onBlur, 'aria-invalid': ariaInvalid, 'aria-describedby': ariaDescribedBy, ...props
}: TextareaProps) {
  const uid = useId()
  const input = useRef<HTMLTextAreaElement>(null)
  const inputId = id ?? `textarea-${uid}`
  const supportingId = `textarea-${uid}-supporting`
  const [current, setValue] = useValue(modelValue ?? value, String(defaultValue ?? ''), onValueChange)
  const [focused, setFocused] = useState(false)
  const field = resolveFieldState({
    supportingText, errorText, error, ariaInvalid, ariaDescribedBy, supportingId, placeholder, value: current, focused,
  })

  useLayoutEffect(() => {
    if (input.current && autoResize) return resizeTextarea(input.current, rows)
  }, [autoResize, current, rows])

  return (
    <div
      className={cn(className)}
      data-slot="textarea"
      data-variant={variant}
      data-floated={field.floated || undefined}
      data-focused={focused || undefined}
      data-invalid={field.invalid || undefined}
      data-disabled={disabled || undefined}
    >
      <div data-slot="textarea-container">
        {variant === 'outlined' ? (
          <fieldset data-slot="textarea-outline" aria-hidden="true">
            <legend data-slot="textarea-notch">{label}</legend>
          </fieldset>
        ) : <span data-slot="textarea-indicator" aria-hidden="true" />}
        {label && <label htmlFor={inputId} data-slot="textarea-label">{label}</label>}
        <textarea
          {...props}
          ref={input}
          id={inputId}
          value={current}
          disabled={disabled}
          maxLength={maxLength}
          data-auto-resize={autoResize || undefined}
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
          rows={rows}
          placeholder={placeholder}
          className={cn(inputClass)}
          data-slot="textarea-input"
          aria-invalid={field.ariaInvalid}
          aria-describedby={field.describedBy}
        />
        {trailing != null && <span data-slot="textarea-trailing">{trailing}</span>}
      </div>
      {(field.supporting || (showCounter && maxLength !== undefined)) && (
        <div data-slot="textarea-supporting-row">
          {field.supporting && <span id={supportingId} data-slot="textarea-supporting">{field.supporting}</span>}
          {showCounter && maxLength !== undefined && (
            <span data-slot="textarea-counter">{formatFieldCounter(current.length, maxLength, '/')}</span>
          )}
        </div>
      )}
    </div>
  )
}
