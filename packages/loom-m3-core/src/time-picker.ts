export interface ClockTime {
  hour: number
  minute: number
  second: number
  fraction?: string
}

export const zeroTime: Readonly<ClockTime> = Object.freeze({ hour: 0, minute: 0, second: 0 })
export const timeParts = ['hour', 'minute'] as const
export type TimePart = typeof timeParts[number]
export type HourCycle = 12 | 24
type TimeLimits = readonly [min: number, max: number]

const timePattern = /^(\d{1,2}):(\d{1,2})(?::(\d{1,2})(?:\.(\d+))?)?$/
export const padTimePart = (value: number) => String(value).padStart(2, '0')

function readTime(value?: string) {
  const match = timePattern.exec(value ?? '')
  if (!match) return
  const [, hours, minutes, seconds, fraction] = match
  const hour = Number(hours)
  const minute = Number(minutes)
  const second = Number(seconds ?? 0)
  if (hour < 24 && minute < 60 && second < 60) return { hour, minute, second, seconds, fraction }
}

export function parseTime(value?: string): ClockTime {
  const time = readTime(value)
  if (!time) return { ...zeroTime }
  const { hour, minute, second, fraction } = time
  return fraction ? { hour, minute, second, fraction } : { hour, minute, second }
}

export function formatTime({ hour, minute, second, fraction }: ClockTime, includeSeconds = true) {
  const minutes = `${padTimePart(hour)}:${padTimePart(minute)}`
  if (!includeSeconds) return minutes
  return `${minutes}:${padTimePart(second)}${fraction ? '.' + fraction : ''}`
}

export function normalizeTime(value?: string) {
  return formatTime(parseTime(value))
}

export function inferTimeStep(value: unknown): 1 | 'any' | undefined {
  const time = typeof value === 'string' ? readTime(value) : undefined
  return time?.fraction ? 'any' : time?.seconds === undefined ? undefined : 1
}

export function resolveTimeLocale(locale?: string): string {
  const fallback = new Intl.DateTimeFormat().resolvedOptions().locale
  try {
    return Intl.getCanonicalLocales(locale)[0] ?? fallback
  } catch {
    return fallback
  }
}

export function resolveHourCycle(locale: string, hourCycle?: HourCycle): HourCycle {
  return hourCycle ?? (new Intl.DateTimeFormat(locale, { hour: 'numeric' }).resolvedOptions().hour12 ? 12 : 24)
}

export function timePeriodLabels(locale: string): [string, string] {
  const format = new Intl.DateTimeFormat(locale, { hour: 'numeric', hourCycle: 'h12', timeZone: 'UTC' })
  const label = (hour: number, fallback: string) =>
    format.formatToParts(Date.UTC(1970, 0, 1, hour)).find(part => part.type === 'dayPeriod')?.value ?? fallback
  return [label(0, 'AM'), label(12, 'PM')]
}

export function timeNumberFormat(locale: string, minimumIntegerDigits = 2) {
  return new Intl.NumberFormat(locale, { minimumIntegerDigits, useGrouping: false })
}

export function timeDigitNormalizer(locale: string) {
  const format = timeNumberFormat(locale, 1)
  const digits = new Map(Array.from({ length: 10 }, (_, value) => [format.format(value), String(value)]))
  return (text: string) => Array.from(text, digit => digits.get(digit) ?? digit).join('')
}

export function parseTimePart(value: string) {
  return /^\d{1,2}$/.test(value) ? Number(value) : Number.NaN
}

export function displayHour(hour: number, cycle: HourCycle) {
  return cycle === 12 ? hour % 12 || 12 : hour
}

export function storedHour(hour: number, cycle: HourCycle, pm: boolean) {
  return cycle === 12 ? hour % 12 + (pm ? 12 : 0) : hour
}

export function timePartLimits(part: TimePart, cycle: HourCycle): TimeLimits {
  if (part === 'minute') return [0, 59]
  return cycle === 12 ? [1, 12] : [0, 23]
}

interface TimePickerEntry {
  hour: string
  minute: string
  pm: boolean
}

export function formatTimePickerEntry(time: ClockTime, cycle: HourCycle): TimePickerEntry {
  return { hour: padTimePart(displayHour(time.hour, cycle)), minute: padTimePart(time.minute), pm: time.hour >= 12 }
}

export function readTimePickerEntry(entry: TimePickerEntry, cycle: HourCycle, base: ClockTime) {
  const hour = parseTimePart(entry.hour)
  const minute = parseTimePart(entry.minute)
  const [minimumHour, maximumHour] = timePartLimits('hour', cycle)
  const [minimumMinute, maximumMinute] = timePartLimits('minute', cycle)
  const validHour = hour >= minimumHour && hour <= maximumHour
  const validMinute = minute >= minimumMinute && minute <= maximumMinute
  const time = validHour && validMinute ? { ...base, hour: storedHour(hour, cycle, entry.pm), minute } : undefined
  return { hour, minute, validHour, validMinute, time }
}

export function wheelOptions([min, max]: TimeLimits) {
  return Array.from({ length: max - min + 1 }, (_, index) => min + index)
}

export function wheelIndex(offset: number, optionHeight: number, count: number) {
  if (optionHeight <= 0 || count <= 0) return 0
  return Math.min(count - 1, Math.max(0, Math.round(offset / optionHeight)))
}

export function moveTimeChoice(key: string, value: number, [min, max]: TimeLimits, wrap = false) {
  switch (key) {
    case 'ArrowUp':
    case 'ArrowRight':
      return value < max ? value + 1 : wrap ? min : max
    case 'ArrowDown':
    case 'ArrowLeft':
      return value > min ? value - 1 : wrap ? max : min
    case 'Home':
      return min
    case 'End':
      return max
  }
}

export function dialTicks(part: TimePart, cycle: HourCycle) {
  return part === 'hour' ? wheelOptions(timePartLimits(part, cycle)) : Array.from({ length: 12 }, (_, index) => index * 5)
}

function dialSteps(part: TimePart) {
  return part === 'hour' ? 12 : 60
}

export function dialGeometry(value: number, part: TimePart, cycle: HourCycle) {
  const steps = dialSteps(part)
  const angle = value % steps / steps * Math.PI * 2
  const radius = part === 'hour' && cycle === 24 && value >= 12 ? 26 : 40
  return {
    angle,
    radius,
    left: `${50 + Math.sin(angle) * radius}%`,
    top: `${50 - Math.cos(angle) * radius}%`,
  }
}

export function dialPointerValue(dx: number, dy: number, part: TimePart, cycle: HourCycle) {
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) return
  const radius = Math.hypot(dx, dy)
  if (radius < 0.1) return
  const steps = dialSteps(part)
  const step = (Math.round(Math.atan2(dx, -dy) / (2 * Math.PI) * steps) + steps) % steps
  if (part === 'minute') return step
  if (cycle === 12) return step || 12
  return radius < 0.33 ? step + 12 : step
}

export function dialPointerValueInBounds({
  clientX, clientY, bounds, part, cycle,
}: {
  clientX: number
  clientY: number
  bounds: { left: number; top: number; width: number; height: number }
  part: TimePart
  cycle: HourCycle
}) {
  return dialPointerValue((clientX - bounds.left) / bounds.width - 0.5, (clientY - bounds.top) / bounds.height - 0.5, part, cycle)
}
