import { type ReactNode } from 'react'
import type { DatePickerMode } from '@southneuhof/loom-m3-core'
import { DatePickerControl } from './_internal/DatePickerControl'
import { type PolymorphicAttributes } from '../lib/attributes'
export interface DatePickerProps extends Omit<PolymorphicAttributes<
  'div',
  | 'modelValue'
  | 'defaultValue'
  | 'onValueChange'
  | 'mode'
  | 'onInvalid'
  | 'label'
  | 'placeholder'
  | 'displayValue'
  | 'minValue'
  | 'maxValue'
  | 'locale'
  | 'disabled'
  | 'error'
  | 'supportingText'
  | 'errorText'
  | 'name'
  | 'required'
  | 'confirmDocked'
  | 'calendarIcon'
  | 'prevIcon'
  | 'nextIcon'
>, 'onInvalid'> {
  modelValue?: string | null
  defaultValue?: string
  onValueChange?: (value: string | null) => void
  mode?: DatePickerMode
  label?: string
  placeholder?: string
  displayValue?: string
  minValue?: string
  maxValue?: string
  locale?: string
  disabled?: boolean
  error?: boolean
  supportingText?: string
  errorText?: string
  name?: string
  required?: boolean
  confirmDocked?: boolean
  teleport?: boolean | string | HTMLElement
  onInvalid?: (invalid: boolean) => void

  calendarIcon?: ReactNode
  prevIcon?: ReactNode
  nextIcon?: ReactNode
}

export function DatePicker({ calendarIcon, prevIcon, nextIcon, onValueChange, ...props }: DatePickerProps) {
  return (
    <DatePickerControl
      {...props}
      selection="date"
      onValueChange={onValueChange && (value => {
        if (value === null || typeof value === 'string') onValueChange(value)
      })}
      calendarIcon={calendarIcon}
      prevIcon={prevIcon}
      nextIcon={nextIcon}
    />
  )
}
