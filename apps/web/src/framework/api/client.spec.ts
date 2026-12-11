import { afterEach, describe, expect, it, vi } from 'vitest'
import { normalizeError } from '../adapters/data/normalize'
import { api } from './index'

const deleteRole = api.mutate('DELETE', '/roles/delete/{id}')
const role = { params: { path: { id: 'role-1' } } }

afterEach(() => vi.unstubAllGlobals())

describe('Carta write outcomes', () => {
  it('preserves a definite conflict and the reason for blocking deletion when Loom normalizes the error', async () => {
    vi.stubGlobal('fetch', async () =>
      Response.json(
        {
          error: 'role_in_use',
          message: 'The role has active assignments.',
          issues: [{ path: ['roles', 0, 'id'], message: 'Remove the assignment first.' }],
          details: { assignmentCount: 3 },
        },
        { status: 409 }
      )
    )

    const error = await deleteRole(role).catch(normalizeError)
    expect(error).toEqual({
      code: 'role_in_use',
      message: 'The role has active assignments.',
      issues: [{ path: ['roles', 0, 'id'], message: 'Remove the assignment first.' }],
      details: { assignmentCount: 3 },
    })
  })

  it.each([408, 503, 200])('marks the write as unsafe to retry when HTTP %s does not confirm the result', async (status) => {
    vi.stubGlobal('fetch', async () => new Response('Unreadable JSON', { status }))

    await expect(deleteRole(role)).rejects.toMatchObject({
      status,
      retryable: false,
      postWrite: true,
      writeOutcome: 'uncertain',
    })
  })

  it('marks a lost connection as an uncertain write', async () => {
    vi.stubGlobal('fetch', async () => {
      throw new Error('Connection lost')
    })
    await expect(deleteRole(role)).rejects.toMatchObject({ message: 'Connection lost', retryable: false, writeOutcome: 'uncertain' })
  })
})

describe('Carta reads', () => {
  it('treats 404 as a missing record and preserves other read errors', async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 404 }))
      .mockResolvedValueOnce(Response.json({ error: 'forbidden' }, { status: 403 }))
    vi.stubGlobal('fetch', fetch)
    const load = api.record('/roles/detail/{id}', { params: { id: 'role-1' } })

    await expect(load()).resolves.toBeUndefined()
    await expect(load()).rejects.toMatchObject({ status: 403, code: 'forbidden' })
  })

  it('uses named path parameters and Carta pagination on the role-permission list', async () => {
    vi.stubGlobal('fetch', async (request: Request) => {
      const url = new URL(request.url)
      const expected = new URL('/roles/role-1/permissions?page=3&pageSize=25&sort=permissionCode&order=desc', request.url)
      url.searchParams.sort()
      expected.searchParams.sort()
      if (url.href !== expected.href || request.credentials !== 'include') return new Response(null, { status: 400 })
      return Response.json({
        data: [{ id: 'permission-1', permissionCode: 'list-users', name: 'List users', description: null, assigned: true }],
        meta: { page: 3, pageSize: 25, total: 54 },
      })
    })

    const load = api.collection('/roles/{roleId}/permissions')
    const result = await load({ query: { page: 3, pageSize: 25, sort: 'permissionCode', order: 'desc' }, searchParameters: { roleId: 'role-1' } })
    expect(result.data).toMatchObject([{ id: 'permission-1', assigned: true }])
    expect(result.meta).toEqual({ page: 3, pageSize: 25, total: 54, totalPage: 3 })
  })
})
