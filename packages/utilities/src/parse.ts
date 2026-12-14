import { formatCurrency, formatDate, formatDateTime, formatDelta, formatHour, formatLargeNumber, formatMonth, formatNumber, formatTime } from './format'

export type DisplayFormatter = (value: unknown) => unknown

export interface DisplayFormatterOptions {
  locale?: string
  currency?: string
  dictionary?: Readonly<Record<string, Readonly<Record<string, string>>>>
  formatters?: Readonly<Record<string, DisplayFormatter>>
}

const asDateString = (value: unknown) => value instanceof Date ? value.toISOString() : String(value)

export function createDisplayFormatters({ locale = 'en-US', currency = 'USD', dictionary = {}, formatters }: DisplayFormatterOptions = {}) {
  const builtIn: Record<string, DisplayFormatter> = {
    number: (value) => formatNumber(Number(value), locale),
    largeNumber: (value) => formatLargeNumber(Number(value), locale),
    currency: (value) => formatCurrency(Number(value), locale, currency),
    month: (value) => formatMonth(asDateString(value), undefined, locale),
    date: (value) => formatDate(asDateString(value), undefined, locale),
    time: (value) => formatTime(asDateString(value), undefined, locale),
    datetime: (value) => formatDateTime(asDateString(value), undefined, locale),
    hour: (value) => formatHour(String(value)),
    delta: (value) => formatDelta(Number(value)),
  }
  const entries = { ...builtIn, ...formatters }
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
