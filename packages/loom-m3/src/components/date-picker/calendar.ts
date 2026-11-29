import { endOfWeek, parseDate, startOfWeek, type CalendarDate } from '@internationalized/date'
import type { ClassValue } from '../../lib/cn'

export type DatePickerMode = 'inline' | 'docked' | 'modal' | 'modal-input'
export type DatePickerRange = [string, string]
export type DateSelection = 'date' | 'range' | 'week'
export type DatePickerValue = string | DatePickerRange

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

export function readDate(value?: string): CalendarDate | undefined {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined
  try {
    const date = parseDate(value)
    return date.toString() === value ? date : undefined
  } catch {
    return undefined
  }
}

export function weekOf(date: CalendarDate, locale: string): DatePickerRange {
  return [startOfWeek(date, locale).toString(), endOfWeek(date, locale).toString()]
}

export function withinBounds(date: CalendarDate, min?: CalendarDate, max?: CalendarDate) {
  return (!min || date.compare(min) >= 0) && (!max || date.compare(max) <= 0)
}

export function dateFieldValue(value?: DatePickerValue) {
  return Array.isArray(value) ? value.join(' – ') : value ?? ''
}
