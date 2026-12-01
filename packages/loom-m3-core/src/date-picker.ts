import { addMonths, addYears, clampDate, daysBetween, firstDayOfWeek, formatDate, isISODate, startOfWeek, endOfWeek, weekday, type ISODate } from '@ui-sdk/core/date'
import type { DatePickerMode, DateSelection } from './types.js'

export { addDays, addMonths, addYears, isISODate, todayDate as todayISODate, type ISODate } from '@ui-sdk/core/date'

export type DatePickerRange = [ISODate, ISODate]
export type DatePickerValue = ISODate | DatePickerRange

interface DatePickerConstraints {
  selection: DateSelection
  locale: string
  min?: ISODate
  max?: ISODate
}

export function compareISODate(a: ISODate, b: ISODate) {
  return a === b ? 0 : a < b ? -1 : 1
}

export function withinDateBounds(value: unknown, min?: ISODate, max?: ISODate): value is ISODate {
  return isISODate(value) && (!isISODate(min) || compareISODate(value, min) >= 0) &&
    (!isISODate(max) || compareISODate(value, max) <= 0)
}

export function clampISODate(date: ISODate, min?: ISODate, max?: ISODate): ISODate {
  return clampDate(date, isISODate(min) ? min : undefined, isISODate(max) ? max : undefined)
}

export function datePickerMonth(date: ISODate) {
  return date.slice(0, 7)
}

export function datePickerYear(date: ISODate) {
  return Number(date.slice(0, 4))
}

export function datePickerMonthNumber(date: ISODate) {
  return Number(date.slice(5, 7))
}

export function datePickerMonthChoice(visible: ISODate, month: number, min?: ISODate, max?: ISODate) {
  const date = addMonths(`${datePickerMonth(visible)}-01`, month - datePickerMonthNumber(visible))
  const candidate = datePickerMonth(date)
  const unavailable = Boolean((min && candidate < datePickerMonth(min)) || (max && candidate > datePickerMonth(max)))
  return { date, unavailable }
}

export function datePickerYearChoice(visible: ISODate, year: number) {
  return addYears(visible, year - datePickerYear(visible))
}

export function datePickerFieldDefaults(selection: DateSelection) {
  return selection === 'date'
    ? { label: 'Select date', placeholder: 'YYYY-MM-DD' }
    : { label: 'Select date range', placeholder: 'YYYY-MM-DD – YYYY-MM-DD' }
}

export function datePickerYearChoices(
  { visible, current, min, max }: { visible: ISODate; current: ISODate; min?: ISODate; max?: ISODate },
) {
  const visibleYear = datePickerYear(visible)
  const currentYear = datePickerYear(current)
  const minYear = isISODate(min) ? datePickerYear(min) : undefined
  const maxYear = isISODate(max) ? datePickerYear(max) : undefined
  const first = minYear ?? Math.max(1, Math.min(visibleYear, maxYear ?? currentYear, currentYear) - 100)
  const last = maxYear ?? Math.min(9999, Math.max(visibleYear, minYear ?? currentYear, currentYear) + 100)
  return Array.from({ length: Math.max(0, last - first + 1) }, (_, index) => first + index)
}

export function formatDatePickerHeading(date: ISODate, locale: string, part: 'month' | 'year' | 'month-year') {
  if (part === 'year') return datePickerYear(date).toLocaleString(locale, { useGrouping: false })
  return formatDate(date, locale, part === 'month' ? { month: 'short' } : { month: 'long', year: 'numeric' })
}

export function datePickerKeyOffset(key: string, columns = 7, dir: 'ltr' | 'rtl' = 'ltr') {
  switch (key) {
    case 'ArrowLeft': return dir === 'rtl' ? 1 : -1
    case 'ArrowRight': return dir === 'rtl' ? -1 : 1
    case 'ArrowUp': return -columns
    case 'ArrowDown': return columns
  }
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

export function datePickerWeek(date: ISODate, locale: string): DatePickerRange {
  const start = firstDayOfWeek(locale)
  return [startOfWeek(date, start), endOfWeek(date, start)]
}

export function isDateInWeek(date: ISODate, week?: DatePickerRange) {
  return Boolean(week && withinDateBounds(date, ...week))
}

export function availableDatePickerWeek(date: unknown, locale: string, min?: ISODate, max?: ISODate) {
  if (!isISODate(date)) return
  const week = datePickerWeek(date, locale)
  if (weekday(week[0]) === firstDayOfWeek(locale) && daysBetween(...week) === 6 &&
    week.every(day => withinDateBounds(day, min, max))) return week
}

export function normalizeDatePickerValue(
  value: unknown,
  { selection, locale, min, max }: DatePickerConstraints,
): DatePickerValue | null | undefined {
  if (value == null || value === '') return null

  const start: unknown = Array.isArray(value) ? value[0] : value
  if (!withinDateBounds(start, min, max)) return
  if (selection === 'date') return typeof value === 'string' ? start : undefined

  if (selection === 'week') {
    const week = availableDatePickerWeek(start, locale, min, max)
    if (week && (typeof value === 'string' ||
      (Array.isArray(value) && value.length === 2 && start === week[0] && value[1] === week[1]))) return week
    return
  }

  if (!Array.isArray(value) || value.length !== 2) return
  const end: unknown = value[1]
  if (withinDateBounds(end, min, max) && compareISODate(end, start) >= 0) return [start, end]
}

export function parseDatePickerInput(text: string, constraints: DatePickerConstraints, end?: string): DatePickerValue | null | undefined {
  const trimmed = end?.trim() ? dateFieldValue([text.trim(), end.trim()]) : text.trim()
  const values = trimmed.split(/\s*[–—]\s*|\s+-\s+/)
  return normalizeDatePickerValue(values.length === 1 ? trimmed : values, constraints)
}

export function formatDatePickerSummary(
  value: DatePickerValue | null | undefined,
  selection: DateSelection,
  locale: string,
) {
  if (!value) return selection === 'date' ? 'Choose date' : 'Start date – End date'
  const format = (date: ISODate) => isISODate(date)
    ? formatDate(date, locale, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
    : date
  return Array.isArray(value) ? value.map(format).join(' – ') : format(value)
}
