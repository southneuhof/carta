import { describe, expect, it } from 'vitest'
import { createMountedFetch } from './mount'
import { hasAssetRequestUrl, runWithAssetRequestUrl, storedAsset } from './storage/assets'

describe('createMountedFetch', () => {
  it('rewrites pathParam into the internal path while preserving other query parameters', async () => {
    const mounted = createMountedFetch(
      (request) => Response.json({ url: request.url }),
      { basePath: '/_api', pathParam: '__carta_path' },
    )

    const response = await mounted(new Request('http://internal.local/_api?__carta_path=users/list&page=2&search=ada'))
    expect(await response.json()).toEqual({
      url: 'http://internal.local/users/list?page=2&search=ada',
    })

    const rootResponse = await mounted(new Request('http://internal.local/_api?__carta_path=&ok=1'))
    expect(await rootResponse.json()).toEqual({
      url: 'http://internal.local/?ok=1',
    })
  })

  it('strips direct basePath prefixes when pathParam is absent', async () => {
    const mounted = createMountedFetch(
      (request) => Response.json({ url: request.url }),
      { basePath: '/_api/', pathParam: '__carta_path' },
    )

    const nested = await mounted(new Request('https://app.example.com/_api/me?expand=roles'))
    expect(await nested.json()).toEqual({
      url: 'https://app.example.com/me?expand=roles',
    })

    const root = await mounted(new Request('https://app.example.com/_api'))
    expect(await root.json()).toEqual({
      url: 'https://app.example.com/',
    })
  })

  it('honors forwarded headers and exposes mounted basePath to storedAsset projections', async () => {
    const mounted = createMountedFetch(
      async (request) => {
        const innerAsset = hasAssetRequestUrl()
          ? storedAsset('uploads/report.txt')
          : await runWithAssetRequestUrl(request.url, () => storedAsset('uploads/report.txt'))
        return Response.json({ url: request.url, assetUrl: innerAsset.url })
      },
      { basePath: '/_api', pathParam: '__carta_path' },
    )

    const response = await mounted(new Request('http://127.0.0.1:3000/_api?__carta_path=files&prefix=uploads%2F', {
      headers: {
        'x-forwarded-proto': 'https, http',
        'x-forwarded-host': 'preview.example.vercel.app, 127.0.0.1:3000',
      },
    }))
    expect(await response.json()).toEqual({
      url: 'https://preview.example.vercel.app/files?prefix=uploads%2F',
      assetUrl: 'https://preview.example.vercel.app/_api/files/object?key=uploads%2Freport.txt',
    })
  })

  it('preserves POST method, headers, and request body', async () => {
    const mounted = createMountedFetch(
      async (request) => Response.json({
        method: request.method,
        url: request.url,
        token: request.headers.get('x-carta-token'),
        contentType: request.headers.get('content-type'),
        body: await request.json(),
      }),
      { basePath: '/_api', pathParam: '__carta_path' },
    )

    const response = await mounted(new Request('https://app.example.com/_api?__carta_path=api/auth/sign-in/email', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-carta-token': 'abc-123',
      },
      body: JSON.stringify({ email: 'user@example.com' }),
    }))
    expect(await response.json()).toEqual({
      method: 'POST',
      url: 'https://app.example.com/api/auth/sign-in/email',
      token: 'abc-123',
      contentType: 'application/json',
      body: { email: 'user@example.com' },
    })
  })

  it('rejects invalid basePath values while accepting normalized paths', () => {
    const noop = () => new Response('ok')
    expect(() => createMountedFetch(noop, { basePath: '/_api' })).not.toThrow()
    expect(() => createMountedFetch(noop, { basePath: '/' })).not.toThrow()
    for (const invalid of ['api', '/_api?a=1', '/_api#hash', '//_api', '/_api/../secret']) {
      expect(() => createMountedFetch(noop, { basePath: invalid })).toThrow()
    }
  })
})
