import { isBoolean, useWebValue } from '../lib/use-web-value'
import { useRef } from 'react'
import { ControlField } from '../lib/control-field'
import type { ReactNode } from 'react'
import { type HTMLAttributes, useRipple, useWebParts } from '../lib/parts'
export interface CheckboxProps extends HTMLAttributes<
  'div',
  'checked' | 'defaultChecked' | 'name' | 'value' | 'disabled' | 'error' | 'required'
> {
  checked?: boolean | 'indeterminate'
  defaultChecked?: boolean | 'indeterminate'
  onCheckedChange?: (value: boolean | 'indeterminate') => void
  name?: string
  value?: string
  disabled?: boolean
  label?: ReactNode
  error?: boolean
  required?: boolean
}
async function register() {
  await import('@ui-sdk/web/checkbox')
}
export function Checkbox(props: CheckboxProps) {
  useRipple()
  useWebParts(register)
  const { checked, defaultChecked, onCheckedChange, label, error, 'aria-invalid': ariaInvalid, ...attributes } = props
  const host = useRef<HTMLElement>(null)
  const controlled = checked === 'indeterminate' ? 'mixed' : checked
  const initial = checked ?? defaultChecked
  useWebValue(host, 'checked', controlled, value => onCheckedChange?.(value === 'mixed' ? 'indeterminate' : value),
    (value): value is boolean | 'mixed' => isBoolean(value) || value === 'mixed')
  const control = (
    <ui-checkbox
      {...attributes}
      data-slot="checkbox"
      data-invalid={error ? '' : undefined}
      aria-invalid={error || ariaInvalid === true ? 'true' : ariaInvalid === false ? 'false' : ariaInvalid}
      ref={host}
      default-checked={initial === 'indeterminate' ? 'mixed' : initial?.toString()}
      aria-checked={initial === 'indeterminate' ? 'mixed' : initial ? 'true' : 'false'}
      role="checkbox"
    >
      <span data-slot="checkbox-box" aria-hidden="true">
        <span data-slot="checkbox-indicator">
          <svg data-slot="checkbox-check" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2">
            <path data-slot="checkbox-check-stroke" pathLength="1" d="m3 9 4 4 8-8" />
          </svg>
          <svg data-slot="checkbox-dash" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2">
            <path data-slot="checkbox-dash-stroke" pathLength="1" d="M4 9h10" />
          </svg>
        </span>
      </span>
    </ui-checkbox>
  )
  return <ControlField name='checkbox' label={label} control={control} />
}
