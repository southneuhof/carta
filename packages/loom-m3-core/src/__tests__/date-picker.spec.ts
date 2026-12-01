import { expect, it, vi } from 'vitest'
import {
  addDays, addMonths, addYears, availableDatePickerWeek, clampISODate, compareISODate, datePickerKeyOffset,
  datePickerYearChoices, formatDatePickerHeading, isDateInWeek, isISODate, normalizeDatePickerValue,
  parseDatePickerInput, todayISODate, withinDateBounds,
} from '../date-picker'

it('validates leap dates and includes both bounds', () => {
  expect(isISODate('1900-02-29')).toBe(false)
  expect(isISODate('2000-02-29')).toBe(true)
  expect(isISODate('2026-2-01')).toBe(false)
  expect(withinDateBounds('2026-06-18', '2026-06-18', '2026-06-20')).toBe(true)
  expect(withinDateBounds('2026-06-20', '2026-06-18', '2026-06-20')).toBe(true)
  expect(withinDateBounds('2026-06-21', '2026-06-18', '2026-06-20')).toBe(false)
  expect(withinDateBounds('2026-06-31', '2026-06-01')).toBe(false)
  expect(compareISODate('2025-12-31', '2026-01-01')).toBeLessThan(0)
})

it('clamps to the nearest valid bound and ignores invalid limits', () => {
  expect(clampISODate('2026-01-15', '2026-02-01', '2026-06-30')).toBe('2026-02-01')
  expect(clampISODate('2026-07-01', '2026-02-01', '2026-06-30')).toBe('2026-06-30')
  expect(clampISODate('2026-05-15', '2026-06-31')).toBe('2026-05-15')
})

it('moves across year boundaries and keeps the closest day in a shorter month', () => {
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  expect(addMonths('2024-01-31', 1)).toBe('2024-02-29')
  expect(addYears('2024-02-29', 1)).toBe('2025-02-28')
  expect(formatDatePickerHeading('0005-03-09', 'en-US', 'month-year')).toBe('March 5')
})

it('uses the requested time zone to determine today', () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  try {
    vi.setSystemTime(new Date('2026-01-01T00:30:00Z'))
    expect(todayISODate('UTC')).toBe('2026-01-01')
    expect(todayISODate('America/Los_Angeles')).toBe('2025-12-31')
  } finally {
    vi.useRealTimers()
  }
})

it('offers bounded years and keeps the visible year in the default window', () => {
  expect(datePickerYearChoices({ current: '2026-01-01', visible: '1990-02-01', min: '1989-12-31', max: '1991-01-01' }))
    .toEqual([1989, 1990, 1991])
  const years = datePickerYearChoices({ current: '2026-01-01', visible: '1840-02-01' })
  expect(years[0]).toBe(1740)
  expect(years).toContain(1840)
  expect(years.at(-1)).toBe(2126)
  expect(datePickerYearChoices({ current: '2026-01-01', visible: '0001-01-01', max: '0002-12-31' }))
    .toEqual([1, 2])
})

it('requires the whole locale week to fit inside the bounds', () => {
  const min = '2026-03-30'
  const max = '2026-04-05'
  const week = availableDatePickerWeek('2026-04-01', 'en-GB', min, max)
  expect(week).toEqual([min, max])
  expect(isDateInWeek('2026-04-05', week)).toBe(true)
  expect(isDateInWeek('2026-04-06', week)).toBe(false)
  expect(availableDatePickerWeek('2026-04-01', 'en-US', min, max)).toBeUndefined()
  expect(availableDatePickerWeek('2026-04-01', 'en-GB', min, '2026-04-04')).toBeUndefined()
  expect(availableDatePickerWeek('0001-01-01', 'en-US')).toBeUndefined()
  expect(availableDatePickerWeek('9999-12-31', 'en-GB')).toBeUndefined()
})

it('uses grid width for vertical movement and reverses only horizontal movement in RTL', () => {
  expect(datePickerKeyOffset('ArrowUp')).toBe(-7)
  expect(datePickerKeyOffset('ArrowDown', 3, 'rtl')).toBe(3)
  expect(datePickerKeyOffset('ArrowLeft', 3)).toBe(-1)
  expect(datePickerKeyOffset('ArrowRight', 3, 'rtl')).toBe(-1)
  expect(datePickerKeyOffset('Enter')).toBeUndefined()
})

it('normalizes complete ranges and distinguishes empty input from invalid input', () => {
  const range = { selection: 'range', locale: 'en-GB', max: '2026-04-05' } as const
  expect(parseDatePickerInput(' 2026-03-30 — 2026-04-05 ', range)).toEqual(['2026-03-30', '2026-04-05'])
  expect(normalizeDatePickerValue(['2026-04-05', '2026-03-30'], range)).toBeUndefined()
  expect(normalizeDatePickerValue(['2026-03-30', '2026-04-06'], range)).toBeUndefined()
  expect(normalizeDatePickerValue(['2026-03-30'], range)).toBeUndefined()
  expect(parseDatePickerInput('   ', range)).toBeNull()
  expect(parseDatePickerInput('2026-03-30', range)).toBeUndefined()
})

it('accepts a week anchor or the exact locale week as a range', () => {
  const constraints = { selection: 'week', locale: 'en-GB' } as const
  expect(normalizeDatePickerValue('2026-04-01', constraints)).toEqual(['2026-03-30', '2026-04-05'])
  expect(parseDatePickerInput('2026-03-30 – 2026-04-05', constraints)).toEqual(['2026-03-30', '2026-04-05'])
  expect(parseDatePickerInput('2026-03-31 – 2026-04-06', constraints)).toBeUndefined()
})
