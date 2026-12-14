import { describe, expect, it } from 'vitest'
import { formatLargeNumber, formatMonth } from '../format'
import { dataURItoBlob, getFileExtension, getObjectValue, indexCompare } from '../object'
import { storage } from '../storage'
import { parseCode, titleCase, truncate } from '../string'

describe('common framework utilities', () => {
  it('converts kebab and snake labels to title case', () => {
    expect(titleCase('user-profile')).toBe('User Profile')
    expect(titleCase('user_profile')).toBe('User Profile')
  })

  it('normalizes text into underscore codes and truncates safely', () => {
    expect(parseCode(' Déjà Vu! 2026 ')).toBe('deja_vu_2026')
    expect(truncate('hello', 0)).toBe('')
    expect(truncate('hello', 4)).toBe('hel\u2026')
    expect(truncate('hello', 5)).toBe('hello')
  })

  it('formats large numbers using Indonesian suffixes for id locales and compact notation otherwise', () => {
    expect(formatLargeNumber(null)).toBe('-')
    expect(formatLargeNumber(999)).toBe('999')
    expect(formatLargeNumber(1_200)).toBe('1,2rb')
    expect(formatLargeNumber(1_200_000)).toBe('1,2jt')
    expect(formatLargeNumber(1_200_000_000)).toBe('1,2mil')
    expect(formatLargeNumber(1_200, 'en-US')).toBe('1.2K')
  })

  it('formats date-only strings in UTC for month formatting', () => {
    expect(formatMonth('2026-01-01', undefined, 'en-US')).toBe('Jan 2026')
  })

  it('compares values by index and returns false when either value is unlisted', () => {
    const values = ['draft', 'review', 'approved']
    expect(indexCompare('moreThan', values, 'approved', 'review')).toBe(true)
    expect(indexCompare('lessThan', values, 'draft', 'review')).toBe(true)
    expect(indexCompare('moreThanOrEqual', values, 'review', 'review')).toBe(true)
    expect(indexCompare('lessThanOrEqual', values, 'review', 'review')).toBe(true)
    expect(indexCompare('moreThan', values, 'review', 'review')).toBe(false)
    expect(indexCompare('lessThan', values, 'unlisted', 'draft')).toBe(false)
    expect(indexCompare('moreThan', values, 'draft', 'unlisted')).toBe(false)
  })

  it('reads nested paths without throwing on null or primitive segments', () => {
    expect(getObjectValue({ a: { b: [10, 20] } }, 'a.b[1]')).toBe(20)
    expect(getObjectValue(null, 'a.b')).toBeUndefined()
    expect(getObjectValue({ a: null }, 'a.b')).toBeUndefined()
  })

  it('returns the final file extension in lowercase or an empty string', () => {
    expect(getFileExtension('invoice')).toBe('')
    expect(getFileExtension('invoice.')).toBe('')
    expect(getFileExtension('invoice.final.PDF')).toBe('pdf')
  })

  it('reads valid browser storage and exact cookie names', () => {
    const key = 'utilities-storage-value'
    try {
      expect(storage.localStorage.get(key)).toBeUndefined()
      storage.localStorage.set(key, { enabled: false })
      expect(storage.localStorage.get(key)).toEqual({ enabled: false })
      localStorage.setItem(key, '{broken')
      expect(storage.localStorage.get(key)).toBeUndefined()

      storage.cookie.set('user_id', '999')
      expect(storage.cookie.get('id')).toBeUndefined()
      expect(storage.cookie.get('user_id')).toBe('999')
      storage.cookie.set('id', 'a=b;c')
      expect(storage.cookie.get('id')).toBe('a=b;c')
    } finally {
      storage.localStorage.delete(key)
      storage.cookie.clear()
    }
  })

  it('converts data URIs to blobs', () => {
    const blob = dataURItoBlob('data:text/plain;base64,aGVsbG8=')
    expect(blob.type).toBe('text/plain')
    expect(blob.size).toBe(5)
  })
})
