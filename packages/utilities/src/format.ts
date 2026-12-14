export function formatCurrency(num: number | undefined | null, locale = 'id-ID', currency = 'IDR') {
  return num != null ? new Intl.NumberFormat(locale, { style: 'currency', currency }).format(num) : '-'
}

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export function formatDate(date: string | undefined | null, options?: Intl.DateTimeFormatOptions, locale = 'id-ID') {
  if (!date) return '-'
  return new Date(date).toLocaleDateString(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    ...(DATE_ONLY_PATTERN.test(date) ? { timeZone: 'UTC' } : {}),
    ...options,
  })
}

export function formatTime(date: string | undefined | null, options?: Intl.DateTimeFormatOptions, locale = 'id-ID') {
  return date ? new Date(date).toLocaleTimeString(locale, { hour: 'numeric', minute: 'numeric', ...options }) : '-'
}

export function formatDateTime(date: string | undefined | null, options?: Intl.DateTimeFormatOptions, locale = 'id-ID') {
  return date
    ? new Date(date).toLocaleString(locale, { year: 'numeric', month: 'long', day: 'numeric', hour: 'numeric', minute: 'numeric', ...options })
    : '-'
}

export function formatMonth(date: string | undefined | null, options?: Intl.DateTimeFormatOptions, locale = 'id-ID') {
  if (!date) return '-'
  return new Date(date).toLocaleDateString(locale, {
    year: 'numeric',
    month: 'short',
    ...(DATE_ONLY_PATTERN.test(date) ? { timeZone: 'UTC' } : {}),
    ...options,
  })
}

export function formatNumber(num: number | undefined | null, locale = 'id-ID') {
  return num != null ? new Intl.NumberFormat(locale, { style: 'decimal', maximumFractionDigits: 2 }).format(num) : '-'
}

export function formatDelta(value: number) {
  const num = Number.isFinite(value) ? value : 0
  return num > 0 ? `+${num.toFixed(2)}%` : `${num.toFixed(2)}%`
}

export function formatHour(label: string) {
  const parts = label.split(' ')
  return parts.length > 1 ? parts[1]! : parts[0] || '-'
}

const ID_SCALES: readonly (readonly [number, string])[] = [
  [1e9, 'mil'],
  [1e6, 'jt'],
  [1e3, 'rb'],
]

export function formatLargeNumber(num: number | undefined | null, locale = 'id-ID') {
  if (num == null) return '-'
  if (!locale.toLowerCase().startsWith('id')) {
    return new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(num)
  }
  const absNum = Math.abs(num)
  for (const [scale, suffix] of ID_SCALES) {
    if (absNum >= scale) {
      return `${new Intl.NumberFormat(locale, { style: 'decimal', maximumFractionDigits: 1 }).format(num / scale)}${suffix}`
    }
  }
  return new Intl.NumberFormat(locale, { style: 'decimal' }).format(num)
}
