import { describe, expect, expectTypeOf, it, vi } from 'vitest'
import type { InferRequestType, InferResponseType } from 'hono/client'
import { createRpcClient, type RpcClient } from '../client'

describe('sdk createRpcClient', () => {
  it('keeps the public request and response types honest', () => {
    type ListResponse = InferResponseType<RpcClient['users']['list']['$get'], 200>
    type CreateRequest = InferRequestType<RpcClient['users']['create']['$post']>
    type UpdateRequest = InferRequestType<RpcClient['users']['update'][':id']['$patch']>
    type CreateResponse = InferResponseType<RpcClient['users']['create']['$post'], 201>
    type DetailArgs = Parameters<RpcClient['users']['detail'][':id']['$get']>[0]
    type PermissionsArgs = Parameters<RpcClient['roles'][':roleId']['permissions']['$get']>[0]
    type PermissionsSort = NonNullable<PermissionsArgs['query']>['sort_by']
    type UpdateInput = { param: { id: string }; json: { name?: string; statusCode?: 'active' | 'expired' | 'expiring_soon' | 'non_active' } }

    expectTypeOf<Extract<keyof RpcClient, 'missing' | 'products'>>().toBeNever()
    expectTypeOf<Extract<keyof RpcClient['users']['list'], '$post'>>().toBeNever()
    expectTypeOf<Extract<keyof RpcClient['api']['auth']['sign-out'], '$get'>>().toBeNever()
    expectTypeOf<Extract<keyof RpcClient['files'], 'presignedUrl'>>().toBeNever()
    expectTypeOf<{ param: { id: string } }>().toExtend<DetailArgs>()
    expectTypeOf<Extract<DetailArgs, undefined>>().toBeNever()
    expectTypeOf<{ param: { roleId: string } }>().toExtend<PermissionsArgs>()
    expectTypeOf<{ query: { page: string } }>().not.toExtend<PermissionsArgs>()
    expectTypeOf<PermissionsSort>().toEqualTypeOf<'permissionCode' | 'name' | 'description' | 'assigned' | undefined>()
    expectTypeOf<ListResponse['data'][number]>().toEqualTypeOf<{ id: string; name: string; email: string; emailVerified: boolean; image: string | null; statusCode: 'active' | 'expired' | 'expiring_soon' | 'non_active'; createdAt: string; updatedAt: string }>()
    expectTypeOf<CreateRequest>().toEqualTypeOf<{ json: { name: string; email: string; password: string; roleIds: string[] } }>()
    expectTypeOf<UpdateRequest>().toMatchTypeOf<UpdateInput>()
    expectTypeOf<UpdateInput>().toMatchTypeOf<UpdateRequest>()
    expectTypeOf<Extract<keyof UpdateRequest['json'], 'email'>>().toBeNever()
    expectTypeOf<CreateResponse>().toEqualTypeOf<{ data: { id: string; name: string; email: string; emailVerified: boolean; image: string | null; statusCode: 'active' | 'expired' | 'expiring_soon' | 'non_active'; createdAt: string; updatedAt: string } }>()
    expectTypeOf<InferResponseType<RpcClient['users']['create']['$post'], 401>>().toEqualTypeOf<{ error: string; message?: string; issues?: Array<{ field?: string; message: string }> }>()
    expectTypeOf<InferResponseType<RpcClient['users']['create']['$post'], 500>>().toEqualTypeOf<{ error: string; message?: string; issues?: Array<{ field?: string; message: string }> }>()
    expectTypeOf<InferResponseType<RpcClient['roles']['delete'][':id']['$delete'], 409>>().toHaveProperty('error')
  })

  it('keeps runtime URLs, nested paths, and credentials unchanged', async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => new Response('{}', { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    try {
      const client = createRpcClient('http://localhost:8787', { headers: { 'x-test': 'sdk' } })
      await client.users.list.$get({ query: { page: '1', limit: '20' } })
      await client.api.auth['sign-out'].$post({ json: {} })
      await client.files.object.$get()

      expect(fetchMock).toHaveBeenCalledTimes(3)
      const requests = fetchMock.mock.calls.map(([input, init]) => ({ url: String(input), init }))
      expect(requests.map(({ url }) => url)).toEqual([
        'http://localhost:8787/users/list?page=1&limit=20',
        'http://localhost:8787/api/auth/sign-out',
        'http://localhost:8787/files/object',
      ])
      expect(requests.every(({ init }) => init?.credentials === 'include')).toBe(true)
      expect(requests.every(({ init }) => new Headers(init?.headers).get('x-test') === 'sdk')).toBe(true)
    } finally {
      vi.unstubAllGlobals()
    }
  })
})
