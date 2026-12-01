import type { ClassValue, DatePickerMode } from '@southneuhof/loom-m3-core'

export type { DatePickerMode, DatePickerRange, DatePickerValue, DateSelection } from '@southneuhof/loom-m3-core'

export interface DatePickerOptions {
  mode?: DatePickerMode
  label?: string
  placeholder?: string
  minValue?: string
  maxValue?: string
  locale?: string
  disabled?: boolean
  error?: boolean
  supportingText?: string
  errorText?: string
  class?: ClassValue
  id?: string
  name?: string
  required?: boolean
  teleport?: boolean | string | HTMLElement
  displayValue?: string
  confirmDocked?: boolean
}
