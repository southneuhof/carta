import { createHash } from 'node:crypto'
import { defineRoute } from '@southneuhof/sprindle'
import { installSprindle, type FileRouteManifest } from '@southneuhof/sprindle/hono'
import { Hono } from 'hono'
import { expect, it } from 'vitest'
import { GET } from './+server'

function fixture(path: string) {
  const manifest: FileRouteManifest = [
    { sourcePath: 'openapi.json/+server.ts', httpPath: '/openapi.json', parameters: [], methods: ['GET'], scopes: [], handlers: { GET } },
    { sourcePath: 'fixture/+server.ts', httpPath: path, parameters: [], methods: ['GET'], scopes: [], handlers: { GET: defineRoute({ action: () => ({ ok: true }) }) } },
  ]
  return installSprindle(new Hono(), manifest)
}

it('revalidates the cached JSON and keeps manifests isolated', async () => {
  const app = fixture('/first')
  const first = await app.request('/openapi.json')
  expect(first.status).toBe(200)
  expect(first.headers.get('content-type')).toBe('application/json; charset=utf-8')
  const cacheControl = 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400'
  expect(first.headers.get('cache-control')).toBe(cacheControl)
  const body = await first.text()
  expect(Object.keys(JSON.parse(body).paths)).toEqual(['/openapi.json', '/first'])
  const etag = `"${createHash('sha256').update(body).digest('hex')}"`
  expect(first.headers.get('etag')).toBe(etag)

  const headers = { 'If-None-Match': etag }
  const cached = await app.request('/openapi.json', { headers })
  expect(cached.status).toBe(304)
  expect(cached.headers.get('etag')).toBe(etag)
  expect(cached.headers.get('cache-control')).toBe(cacheControl)
  expect(await cached.text()).toBe('')
  expect(await (await app.request('/openapi.json')).text()).toBe(body)

  const other = await fixture('/second').request('/openapi.json', { headers })
  expect(other.status).toBe(200)
  expect(other.headers.get('etag')).not.toBe(etag)
  expect(Object.keys((await other.json()).paths)).toEqual(['/openapi.json', '/second'])
})
