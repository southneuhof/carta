const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/
const ID_SCALES: readonly (readonly [number, string])[] = [[1e9, 'mil'], [1e6, 'jt'], [1e3, 'rb']]

const fmtNum = (num: number | undefined | null, locale: string, options: Intl.NumberFormatOptions) =>
  num != null ? new Intl.NumberFormat(locale, options).format(num) : '-'

const fmtDate = (date: string | undefined | null, locale: string, base: Intl.DateTimeFormatOptions, options?: Intl.DateTimeFormatOptions, utcDateOnly = false) =>
  date ? new Intl.DateTimeFormat(locale, { ...base, ...(utcDateOnly && DATE_ONLY.test(date) ? { timeZone: 'UTC' } : {}), ...options }).format(new Date(date)) : '-'

export const formatCurrency = (num: number | undefined | null, locale = 'id-ID', currency = 'IDR') =>
  fmtNum(num, locale, { style: 'currency', currency })
export const formatNumber = (num: number | undefined | null, locale = 'id-ID') =>
  fmtNum(num, locale, { style: 'decimal', maximumFractionDigits: 2 })
export const formatDate = (date: string | undefined | null, options?: Intl.DateTimeFormatOptions, locale = 'id-ID') =>
  fmtDate(date, locale, { year: 'numeric', month: 'long', day: 'numeric' }, options, true)
export const formatTime = (date: string | undefined | null, options?: Intl.DateTimeFormatOptions, locale = 'id-ID') =>
  fmtDate(date, locale, { hour: 'numeric', minute: 'numeric' }, options)
export const formatDateTime = (date: string | undefined | null, options?: Intl.DateTimeFormatOptions, locale = 'id-ID') =>
  fmtDate(date, locale, { year: 'numeric', month: 'long', day: 'numeric', hour: 'numeric', minute: 'numeric' }, options)
export const formatMonth = (date: string | undefined | null, options?: Intl.DateTimeFormatOptions, locale = 'id-ID') =>
  fmtDate(date, locale, { year: 'numeric', month: 'short' }, options, true)

export const formatDelta = (value: number) => {
  const num = Number.isFinite(value) ? value : 0
  return `${num > 0 ? '+' : ''}${num.toFixed(2)}%`
}

export const formatHour = (label: string) => {
  const parts = label.split(' ')
  return parts.length > 1 ? parts[1]! : parts[0] || '-'
}

export function formatLargeNumber(num: number | undefined | null, locale = 'id-ID') {
  if (num == null) return '-'
  if (!locale.toLowerCase().startsWith('id')) return fmtNum(num, locale, { notation: 'compact', maximumFractionDigits: 1 })
  const scaled = ID_SCALES.find(([scale]) => Math.abs(num) >= scale)
  return scaled
    ? `${fmtNum(num / scaled[0], locale, { style: 'decimal', maximumFractionDigits: 1 })}${scaled[1]}`
    : fmtNum(num, locale, { style: 'decimal' })
}
