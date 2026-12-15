import { describe, expect, it, vi } from 'vitest'
import { legacyViewRedirect, normalizeHashUrl, normalizeLegacyHashLocation } from '../legacy-urls'

const location = (query: Record<string, string | string[]>) => ({ path: '/', query, hash: '' })

describe('legacy hash URLs', () => {
  it('rewrites a hash route to its history-mode path', () => {
    expect(normalizeHashUrl('https://app.test/#/settings/roles?page=2')).toBe('/settings/roles?page=2')
    expect(normalizeHashUrl('https://app.test/settings/roles')).toBeUndefined()
  })

  it('replaces the browser location on boot without adding history entries', () => {
    const replaceState = vi.fn()
    normalizeLegacyHashLocation({
      location: { href: 'https://app.test/#/settings/roles' },
      history: { state: { key: 1 }, replaceState },
    } as unknown as Window)

    expect(replaceState).toHaveBeenCalledWith({ key: 1 }, '', '/settings/roles')
  })

  it('leaves history-mode locations alone', () => {
    const replaceState = vi.fn()
    normalizeLegacyHashLocation({
      location: { href: 'https://app.test/settings/roles' },
      history: { state: null, replaceState },
    } as unknown as Window)

    expect(replaceState).not.toHaveBeenCalled()
  })
})

describe('old record paths', () => {
  it.each(['roles', 'users'])('redirects old %s bookmarks and keeps their query and hash', (feature) => {
    const path = `/settings/${feature}/7`
    const query = { tab: ['summary', 'metadata'], flag: null }
    const hash = '#activity'
    expect(legacyViewRedirect({ ...location({}), path, query, hash })).toEqual({ path: `${path}/detail`, query, hash })
    expect(legacyViewRedirect({ ...location({}), path: `/settings/${feature}/create` })).toBeUndefined()
  })
})

describe.each(['roles', 'users'])('legacy %s query URLs', (feature) => {
  const base = `/settings/${feature}`
  const redirect = (view: string | string[], id?: string[]) => legacyViewRedirect(location({ [`${feature}_view`]: view, ...(id && { [`${feature}_id`]: id }), tab: 'summary' }))

  it('rewrites the first view and encoded identity while preserving unrelated query values', () => {
    const query = { tab: 'summary' }
    expect(redirect('list')).toEqual({ path: base, query })
    expect(redirect(['detail', 'update'], ['a/b', '7'])).toEqual({ path: `${base}/a%2Fb/detail`, query })
    expect(redirect('update', ['7'])).toEqual({ path: `${base}/7/edit`, query })
  })

  it.each(['create', 'archive', 'detail', 'constructor'])('falls back to the list for an invalid %s bookmark', (view) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    try {
      expect(redirect(view)).toEqual({ path: base, query: { tab: 'summary' } })
      expect(warn).toHaveBeenCalledOnce()
    } finally {
      warn.mockRestore()
    }
  })
})
