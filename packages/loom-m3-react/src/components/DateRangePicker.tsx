import type { ReactNode } from 'react'
import type { DateRangeUnit } from '@southneuhof/loom-m3-core'
import type { DatePickerProps } from './DatePicker'
import { DatePickerControl } from './_internal/DatePickerControl'
export interface DateRangePickerProps extends Omit<DatePickerProps, 'modelValue' | 'defaultValue' | 'onValueChange'> {
  modelValue?: [string, string] | null
  defaultValue?: [string, string]
  onValueChange?: (value: [string, string] | null) => void
  unit?: DateRangeUnit

  calendarIcon?: ReactNode
  prevIcon?: ReactNode
  nextIcon?: ReactNode
}

export function DateRangePicker({ calendarIcon, prevIcon, nextIcon, onValueChange, ...props }: DateRangePickerProps) {
  const { unit, ...attributes } = props
  return (
    <DatePickerControl
      {...attributes}
      selection={unit === 'week' ? 'week' : 'range'}
      onValueChange={onValueChange && (value => {
        if (value === null || Array.isArray(value)) onValueChange(value)
      })}
      calendarIcon={calendarIcon}
      prevIcon={prevIcon}
      nextIcon={nextIcon}
    />
  )
}
