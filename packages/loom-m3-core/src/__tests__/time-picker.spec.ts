import { describe, expect, it } from 'vitest'
import {
  dialGeometry, dialPointerValue, dialTicks, displayHour, formatTime, inferTimeStep, moveTimeChoice,
  normalizeTime, parseTime, parseTimePart, resolveHourCycle, resolveTimeLocale, storedHour,
  timeDigitNormalizer, timeNumberFormat, timePeriodLabels, wheelIndex, wheelOptions,
} from '../time-picker'

describe('time values', () => {
  it('pads single-digit fields and preserves fractional seconds', () => {
    expect(normalizeTime('7:5')).toBe('07:05:00')
    expect(normalizeTime('7:5:2.005')).toBe('07:05:02.005')
    expect(formatTime(parseTime('23:59:59'), false)).toBe('23:59')
  })

  it.each([undefined, '', '24:00', '12:60', '05:30:60', '05:30.4', '04:20:15Z'])(
    'uses midnight for an absent or invalid time (%s)',
    value => expect(normalizeTime(value)).toBe('00:00:00'),
  )

  it('infers native input precision from the fields, independent of padding', () => {
    expect(inferTimeStep('07:05')).toBeUndefined()
    expect(inferTimeStep('7:5:0')).toBe(1)
    expect(inferTimeStep('07:05:00.1')).toBe('any')
    expect(inferTimeStep('07:05:00.')).toBeUndefined()
    expect(inferTimeStep(70500)).toBeUndefined()
  })
})

describe('locale and hour cycle', () => {
  it('uses the locale hour cycle unless a caller overrides it', () => {
    expect(resolveTimeLocale('en-us')).toBe('en-US')
    expect(resolveTimeLocale('invalid_locale')).toBe(new Intl.DateTimeFormat().resolvedOptions().locale)
    expect(resolveHourCycle('en-US')).toBe(12)
    expect(resolveHourCycle('en-GB')).toBe(24)
    expect(resolveHourCycle('en-GB-u-hc-h12')).toBe(12)
    expect(resolveHourCycle('en-US', 24)).toBe(24)
  })

  it('distinguishes midnight and noon and uses localized day periods', () => {
    expect(displayHour(0, 12)).toBe(12)
    expect(displayHour(0, 24)).toBe(0)
    expect(storedHour(12, 12, false)).toBe(0)
    expect(storedHour(12, 12, true)).toBe(12)
    expect(timePeriodLabels('ja-JP')).toEqual(['午前', '午後'])
  })

  it('accepts localized digits and rejects mixed digit and letter input', () => {
    const normalize = timeDigitNormalizer('ar-EG')
    expect(timeNumberFormat('ar-EG').format(7)).toBe('٠٧')
    expect(parseTimePart(normalize('٢3'))).toBe(23)
    expect(parseTimePart(normalize('٢x'))).toBeNaN()
  })
})

describe('dial and wheel', () => {
  it('uses two hour rings and five-minute labels', () => {
    const hours = dialTicks('hour', 24)
    expect(hours).toHaveLength(24)
    expect(hours.slice(11, 14)).toEqual([11, 12, 13])
    expect(dialTicks('hour', 12)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
    expect(dialTicks('minute', 24)).toEqual([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55])
    expect(dialGeometry(3, 'hour', 24)).toEqual({ angle: Math.PI / 2, radius: 40, left: '90%', top: '50%' })
    expect(dialGeometry(15, 'hour', 24)).toEqual({ angle: Math.PI / 2, radius: 26, left: '76%', top: '50%' })
  })

  it('ignores clicks near the center and distinguishes ring, direction and minute precision', () => {
    expect(dialPointerValue(0, 0.09, 'hour', 24)).toBeUndefined()
    expect(dialPointerValue(0, -0.4, 'hour', 12)).toBe(12)
    expect(dialPointerValue(0, -0.4, 'hour', 24)).toBe(0)
    expect(dialPointerValue(0, -0.26, 'hour', 24)).toBe(12)
    expect(dialPointerValue(-0.26, 0, 'hour', 24)).toBe(21)
    expect(dialPointerValue(Math.sin(Math.PI / 15) * 0.4, -Math.cos(Math.PI / 15) * 0.4, 'minute', 24)).toBe(2)
  })

  it('rounds fractional scroll positions and clamps overscroll', () => {
    expect(wheelOptions([8, 12])).toEqual([8, 9, 10, 11, 12])
    expect(wheelIndex(-25, 20, 5)).toBe(0)
    expect(wheelIndex(29, 20, 5)).toBe(1)
    expect(wheelIndex(30, 20, 5)).toBe(2)
    expect(wheelIndex(200, 20, 5)).toBe(4)
    expect(wheelIndex(30, 0, 5)).toBe(0)
  })

  it('wraps a dial and stops a wheel at the limits', () => {
    expect(moveTimeChoice('ArrowUp', 12, [1, 12], true)).toBe(1)
    expect(moveTimeChoice('ArrowLeft', 0, [0, 59], true)).toBe(59)
    expect(moveTimeChoice('ArrowDown', 1, [1, 12])).toBe(1)
    expect(moveTimeChoice('ArrowRight', 12, [1, 12])).toBe(12)
    expect(moveTimeChoice('Home', 8, [1, 12])).toBe(1)
    expect(moveTimeChoice('End', 8, [1, 12])).toBe(12)
    expect(moveTimeChoice('Tab', 8, [1, 12])).toBeUndefined()
  })
})
