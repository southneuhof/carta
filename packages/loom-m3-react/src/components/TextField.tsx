import { useId, type ReactNode } from 'react'
import type { FieldVariant } from '@southneuhof/loom-m3-core'
import { type HTMLAttributes, useWebParts } from '../lib/parts'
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

  leading?: ReactNode
  trailing?: ReactNode
}
async function register() {
  const { defineTextFieldCounter } = await import('@southneuhof/loom-m3-web/text-field-counter')
  defineTextFieldCounter()
}
export function TextField({ leading, trailing, ...props }: TextFieldProps) {
  const reactId = useId()
  useWebParts(register)
  const {
    variant = 'outlined',
    label,
    supportingText,
    errorText,
    error,
    prefix,
    suffix,
    type = 'text',
    id = `m3-field-${reactId}`,
    className,
    inputClass,
    showCounter,
    maxLength = props.maxLength,
    placeholder,
    'aria-invalid': ariaInvalid,
    'aria-describedby': ariaDescribedBy,
    ...attributes
  } = props
  const hasCounter = showCounter && maxLength !== undefined
  const Wrapper = hasCounter ? 'loom-text-field-counter' : 'div'
  const supporting = errorText || supportingText
  const supportingId = supporting ? `${id}-supporting` : undefined
  const describedBy = [ariaDescribedBy, supportingId].filter(Boolean).join(' ') || undefined
  return (
    <Wrapper
      className={className}
      data-slot="text-field"
      data-variant={variant}
      data-floated={placeholder ? '' : undefined}
    >
      <div data-slot="text-field-container">
        {variant === 'outlined' ? (
          <fieldset data-slot="text-field-outline" aria-hidden="true">
            <legend>{label}</legend>
          </fieldset>
        ) : (
          <span data-slot="text-field-indicator" aria-hidden="true" />
        )}
        {label && (
          <label htmlFor={id} data-slot="text-field-label">
            {label}
          </label>
        )}
        {Boolean(leading) && <span data-slot="text-field-leading">{leading}</span>}
        <div data-slot="text-field-content">
          {prefix && <span data-slot="text-field-prefix">{prefix}</span>}
          <input
            {...attributes}
            id={id}
            type={type}
            maxLength={maxLength}
            placeholder={placeholder || (label ? ' ' : undefined)}
            className={inputClass}
            data-slot="text-field-input"
            aria-invalid={error || errorText ? true : ariaInvalid}
            aria-describedby={describedBy}
          />
          {suffix && <span data-slot="text-field-suffix">{suffix}</span>}
        </div>
        {Boolean(trailing) && <span data-slot="text-field-trailing">{trailing}</span>}
      </div>
      {(supporting || hasCounter) && (
        <div data-slot="text-field-supporting-row">
          {supporting && (
            <span id={supportingId} data-slot="text-field-supporting">
              {supporting}
            </span>
          )}
          {hasCounter && (
            <span data-slot="text-field-counter">
              {String(attributes.value ?? '').length} / {maxLength}
            </span>
          )}
        </div>
      )}
    </Wrapper>
  )
}
