import { formatCurrency, formatDate, formatDateTime, formatDelta, formatHour, formatLargeNumber, formatMonth, formatNumber, formatTime } from './format'

export type DisplayFormatter = (value: unknown) => unknown
export interface DisplayFormatterOptions {
  locale?: string
  currency?: string
  dictionary?: Readonly<Record<string, Readonly<Record<string, string>>>>
  formatters?: Readonly<Record<string, DisplayFormatter>>
}

const asNumber = (v: unknown) => (v == null ? undefined : Number(v))
const asDate = (v: unknown) => (v == null ? undefined : v instanceof Date ? v.toISOString() : String(v))

export function createDisplayFormatters({ locale = 'en-US', currency = 'USD', dictionary = {}, formatters }: DisplayFormatterOptions = {}) {
  const entries: Record<string, DisplayFormatter> = {
    number: (v) => formatNumber(asNumber(v), locale),
    largeNumber: (v) => formatLargeNumber(asNumber(v), locale),
    currency: (v) => formatCurrency(asNumber(v), locale, currency),
    month: (v) => formatMonth(asDate(v), undefined, locale),
    date: (v) => formatDate(asDate(v), undefined, locale),
    time: (v) => formatTime(asDate(v), undefined, locale),
    datetime: (v) => formatDateTime(asDate(v), undefined, locale),
    hour: (v) => (v == null ? '-' : formatHour(String(v))),
    delta: (v) => formatDelta(asNumber(v) ?? 0),
    ...formatters,
  }
  return {
    has: (key: string) => Object.hasOwn(entries, key) || Object.hasOwn(dictionary, key),
    format(key: string, value: unknown) {
      if (Object.hasOwn(entries, key)) return entries[key]!(value)
      const values = Object.hasOwn(dictionary, key) ? dictionary[key] : undefined
      const token = String(value)
      return values && Object.hasOwn(values, token) ? values[token] : value
    },
  }
}

export type DisplayFormatters = ReturnType<typeof createDisplayFormatters>
