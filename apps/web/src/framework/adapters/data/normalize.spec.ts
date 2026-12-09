import { WriteRefreshError } from '@southneuhof/loom'
import { describe, expect, it, vi } from 'vitest'
import { normalizeCollection, normalizeError, normalizeRecord } from './normalize'

describe('web data adapter', () => {
  it.each([null, {}, { data: null }, { data: {} }])('rejects malformed collection envelopes instead of showing an empty result: %j', (payload) => {
    expect(() => normalizeCollection(payload)).toThrow('invalid collection envelope')
  })

  it.each([{ total: -1 }, { page: 0 }, { limit: 0 }, { pageSize: 1.5 }, { totalPage: Infinity }, { total: Number.MAX_SAFE_INTEGER + 1 }, { page: '1' }])(
    'rejects invalid supplied collection metadata: %j',
    (meta) => {
      expect(() => normalizeCollection({ data: [], meta })).toThrow('invalid collection metadata')
    }
  )

  it('rejects a malformed metadata envelope', () => {
    expect(() => normalizeCollection({ data: [], meta: null })).toThrow('invalid collection metadata')
  })

  it('retains empty collections and optional metadata without requiring pagination', () => {
    expect(normalizeCollection([])).toEqual({ data: [] })
    expect(normalizeCollection({ data: [], total: 0, limit: 10 })).toEqual({
      data: [],
      meta: { total: 0, page: undefined, pageSize: 10, totalPage: 0 },
    })
    expect(normalizeCollection({ data: [] })).toEqual({
      data: [],
      meta: { total: undefined, page: undefined, pageSize: undefined, totalPage: undefined },
    })
  })

  it('normalizes the project collection envelope once', () => {
    expect(normalizeCollection({ data: [{ id: '1' }], page: 1, limit: 10, total: 21 })).toEqual({
      data: [{ id: '1' }],
      meta: { page: 1, pageSize: 10, total: 21, totalPage: 3 },
    })
  })

  it('preserves canonical nested metadata', () => {
    expect(
      normalizeCollection({
        data: [{ id: '1' }],
        meta: { page: 2, pageSize: 10, total: 21, totalPage: 3 },
      })
    ).toEqual({
      data: [{ id: '1' }],
      meta: { page: 2, pageSize: 10, total: 21, totalPage: 3 },
    })
  })

  it('unwraps record envelopes using the configured adapter function shape', () => {
    expect(normalizeRecord({ data: { id: '1' } })).toEqual({ id: '1' })
    expect(normalizeRecord({ id: '1' })).toEqual({ id: '1' })
  })

  it('keeps post-write error details when it normalizes the message', () => {
    const error = Object.assign(new Error('The write may have completed.'), {
      code: 'RESOURCE_RESULT_INVALID',
      operation: 'update',
      retryable: false,
      postWrite: true,
    })

    expect(normalizeError(error)).toEqual({
      message: 'The write may have completed.',
      code: 'RESOURCE_RESULT_INVALID',
      operation: 'update',
      retryable: false,
      postWrite: true,
    })
  })

  it('preserves read recovery for a confirmed deletion with no return value', async () => {
    const refresh = vi.fn(async () => {})
    const cause = new Error('Refresh failed.')
    const error = new WriteRefreshError('delete', 'users', undefined, refresh, cause)
    const normalized = normalizeError(error)

    if (!(normalized instanceof WriteRefreshError)) throw new Error('The data adapter discarded the write outcome.')
    expect(normalized.result).toBeUndefined()
    expect(normalized.cause).toBe(cause)
    await normalized.refresh()
    expect(refresh).toHaveBeenCalledOnce()
  })
})
