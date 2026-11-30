import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type { FieldVariant } from '@southneuhof/loom-m3-core'
import { type HTMLAttributes } from '../lib/parts'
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

export function Textarea({ trailing, ...props }: TextareaProps) {
  const reactId = useId()
  const {
    variant = 'outlined',
    value,
    defaultValue,
    modelValue,
    onValueChange,
    onChange,
    maxLength,
    showCounter,
    autoResize,
    label,
    supportingText,
    errorText,
    error,
    rows = 3,
    id = `m3-field-${reactId}`,
    className,
    inputClass,
    placeholder,
    'aria-invalid': ariaInvalid,
    'aria-describedby': ariaDescribedBy,
    ...attributes
  } = props
  const input = useRef<HTMLTextAreaElement>(null)
  const [length, setLength] = useState(String(modelValue ?? defaultValue ?? value ?? '').length)
  const count = modelValue?.length ?? length

  useLayoutEffect(() => {
    const field = input.current
    if (!field || !autoResize) return
    field.style.height = '0px'
    field.style.minHeight = rows + 'lh'
    field.style.height = field.scrollHeight + 'px'
    return () => {
      field.style.height = ''
      field.style.minHeight = ''
    }
  }, [autoResize, count, rows, modelValue])

  const supporting = errorText || supportingText
  const supportingId = supporting ? `${id}-supporting` : undefined
  const describedBy = [ariaDescribedBy, supportingId].filter(Boolean).join(' ') || undefined
  return (
    <div
      className={className}
      data-slot="textarea"
      data-variant={variant}
      data-floated={placeholder || count ? '' : undefined}
      data-invalid={Boolean(error || errorText) || undefined}
      data-disabled={attributes.disabled || undefined}
    >
      <div data-slot="textarea-container">
        {variant === 'outlined' ? (
          <fieldset data-slot="textarea-outline" aria-hidden="true">
            <legend>{label}</legend>
          </fieldset>
        ) : (
          <span data-slot="textarea-indicator" aria-hidden="true" />
        )}
        {label && (
          <label htmlFor={id} data-slot="textarea-label">
            {label}
          </label>
        )}
        <textarea
          {...attributes}
          ref={input}
          id={id}
          value={modelValue}
          defaultValue={defaultValue ?? value}
          maxLength={maxLength}
          data-auto-resize={autoResize || undefined}
          onChange={event => {
            const next = event.currentTarget.value
            setLength(next.length)
            onChange?.(event)
            onValueChange?.(next)
          }}
          rows={rows}
          placeholder={placeholder || (label ? ' ' : undefined)}
          className={inputClass}
          data-slot="textarea-input"
          aria-invalid={error || errorText ? true : ariaInvalid}
          aria-describedby={describedBy}
        />
        {Boolean(trailing) && <span data-slot="textarea-trailing">{trailing}</span>}
      </div>
      {(supporting || (showCounter && maxLength !== undefined)) && (
        <div data-slot="textarea-supporting-row">
          {supporting && <span id={supportingId} data-slot="textarea-supporting">{supporting}</span>}
          {showCounter && maxLength !== undefined && <span data-slot="textarea-counter">{count}/{maxLength}</span>}
        </div>
      )}
    </div>
  )
}
