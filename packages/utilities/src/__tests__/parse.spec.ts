import { describe, expect, it } from 'vitest'
import { createDisplayFormatters } from '../parse'

describe('createDisplayFormatters', () => {
  it('formats built-in keys, custom formatters, and dictionaries without shared mutable state', () => {
    const en = createDisplayFormatters({
      locale: 'en-US',
      currency: 'USD',
      dictionary: { status: { pending: 'Pending', hidden: '' } },
      formatters: { custom: (value) => `custom:${String(value)}` },
    })
    const id = createDisplayFormatters({ locale: 'id-ID', currency: 'IDR' })

    expect(en.has('number')).toBe(true)
    expect(en.has('custom')).toBe(true)
    expect(en.has('status')).toBe(true)
    expect(en.has('missing')).toBe(false)

    expect(en.format('number', 1234.5)).toBe('1,234.5')
    expect(en.format('currency', 182.5)).toBe('$182.50')
    expect(en.format('date', '2026-11-24')).toBe('November 24, 2026')
    expect(en.format('delta', 3)).toBe('+3.00%')
    expect(en.format('hour', '2026-05-14 09:30')).toBe('09:30')
    expect(en.format('custom', 12)).toBe('custom:12')
    expect(en.format('status', 'pending')).toBe('Pending')
    expect(en.format('status', 'hidden')).toBe('')
    expect(en.format('status', 'toString')).toBe('toString')
    expect(en.format('missing', 'raw')).toBe('raw')

    expect(id.has('custom')).toBe(false)
    expect(id.format('number', 1234)).toBe('1.234')
  })

  it('returns fallback dashes for nullish built-in formatter inputs', () => {
    const en = createDisplayFormatters({ locale: 'en-US', currency: 'USD' })
    for (const key of ['number', 'largeNumber', 'currency', 'date', 'month', 'time', 'datetime', 'hour']) {
      expect(en.format(key, null)).toBe('-')
      expect(en.format(key, undefined)).toBe('-')
    }
    expect(en.format('delta', null)).toBe('0.00%')
    expect(en.format('delta', undefined)).toBe('0.00%')
  })
})
