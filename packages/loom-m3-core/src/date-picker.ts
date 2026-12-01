import { endOfWeek, firstDayOfWeek, formatDate, isISODate, startOfWeek } from '@ui-sdk/core/date'
import type { DatePickerMode, DateSelection } from './types.js'

export type DatePickerValue = string | [string, string]

interface DatePickerConstraints {
  selection: DateSelection
  locale: string
  min?: string
  max?: string
}

export function dateFieldValue(value?: DatePickerValue | null) {
  return Array.isArray(value) ? value.join(' – ') : value ?? ''
}

export function requiresDatePickerConfirmation({ mode, selection, confirmDocked }: {
  mode: DatePickerMode
  selection: DateSelection
  confirmDocked?: boolean
}): boolean {
  return mode === 'modal' || mode === 'modal-input' || (mode === 'docked' && (confirmDocked ?? selection === 'date'))
}

export function datePickerWeek(date: string, locale: string): [string, string] {
  const start = firstDayOfWeek(locale)
  return [startOfWeek(date, start), endOfWeek(date, start)]
}

export function parseDatePickerInput(
  text: string,
  { selection, locale, min, max }: DatePickerConstraints,
): DatePickerValue | null | undefined {
  if (!text.trim()) return null

  const values = text.trim().split(/\s*[–—]\s*|\s+-\s+/)
  const [start, end] = values
  const withinBounds = (value: string) =>
    isISODate(value) && (!isISODate(min) || value >= min) && (!isISODate(max) || value <= max)
  if (!withinBounds(start)) return
  if (selection === 'date') return values.length === 1 ? start : undefined
  if (selection === 'week') {
    const week = datePickerWeek(start, locale)
    if (!week.every(withinBounds)) return
    if (values.length === 1 || (values.length === 2 && start === week[0] && end === week[1])) return week
    return
  }
  if (values.length === 2 && withinBounds(end) && end >= start) return [start, end]
}

export function formatDatePickerSummary(
  value: DatePickerValue | null | undefined,
  selection: DateSelection,
  locale: string,
) {
  if (!value) return selection === 'date' ? 'Choose date' : 'Start date – End date'
  const format = (date: string) => isISODate(date)
    ? formatDate(date, locale, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
    : date
  return Array.isArray(value) ? value.map(format).join(' – ') : format(value)
}
