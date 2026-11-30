import { ControlField } from '../lib/control-field'
import type { ReactNode } from 'react'
import { type HTMLAttributes, useRipple } from '../lib/parts'
export interface RadioGroupItemProps extends HTMLAttributes<'div', 'value' | 'disabled' | 'error'> {
  value: string
  disabled?: boolean
  label?: ReactNode
  error?: boolean
}

export function RadioGroupItem(props: RadioGroupItemProps) {
  useRipple()
  const { error, label, 'aria-invalid': ariaInvalid, ...attributes } = props
  const control = (
    <ui-radio
      {...attributes}
      data-slot="radio-group-item"
      data-invalid={error ? '' : undefined}
      aria-invalid={error || ariaInvalid === true ? 'true' : ariaInvalid === false ? 'false' : ariaInvalid}
    >
      <span data-slot="radio-group-ring" aria-hidden="true">
        <span data-slot="radio-group-indicator" />
      </span>
    </ui-radio>
  )
  return <ControlField name='radio-group' label={label} control={control} />
}
