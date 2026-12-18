import { describe, expect, it } from 'vitest'
import worker, { createCloudflareWorker } from './cloudflare'
import { getDatabaseTarget, getDb, hasRequestDb } from './db'
import { resolveAuthOrigins } from './routes/auth/auth'
import { getStorageTarget } from './storage'
import { storedAsset } from './storage/assets'

describe('cloudflare worker', () => {
  it('routes /_api/health and /_api/openapi.json to app.fetch without requiring DATABASE_URL', async () => {
    const previousDatabaseUrl = process.env.DATABASE_URL
    delete process.env.DATABASE_URL
    try {
      const healthResponse = await worker.fetch(new Request('https://carta.workers.dev/_api/health'), {})
      expect(healthResponse.status).toBe(200)
      expect(await healthResponse.json()).toEqual({ ok: true })

      const openapiResponse = await worker.fetch(new Request('https://carta.workers.dev/_api/openapi.json'), {})
      expect(openapiResponse.status).toBe(200)
      const document = await openapiResponse.json() as { openapi?: string; paths?: Record<string, unknown> }
      expect(document.openapi).toMatch(/^3\.1/)
      expect(document.paths).toHaveProperty('/health')
    } finally {
      if (previousDatabaseUrl === undefined) delete process.env.DATABASE_URL
      else process.env.DATABASE_URL = previousDatabaseUrl
    }
  })

  it('delegates non-/_api requests to ASSETS binding and returns 404 when unbound', async () => {
    const seenUrls: string[] = []
    const assetsResponse = await worker.fetch(
      new Request('https://carta.workers.dev/users/42?tab=roles'),
      {
        ASSETS: {
          async fetch(request) {
            seenUrls.push(request.url)
            return new Response('<html>spa</html>', { status: 200, headers: { 'content-type': 'text/html' } })
          },
        },
      },
    )
    expect(assetsResponse.status).toBe(200)
    expect(await assetsResponse.text()).toBe('<html>spa</html>')
    expect(seenUrls).toEqual(['https://carta.workers.dev/users/42?tab=roles'])

    const notFoundResponse = await worker.fetch(new Request('https://carta.workers.dev/users/42'), {})
    expect(notFoundResponse.status).toBe(404)
  })

  it('rejects pglite:// inside a Worker request that accesses getDb()', async () => {
    const customWorker = createCloudflareWorker(() => {
      getDb()
      return new Response('ok')
    })

    await expect(
      customWorker.fetch(new Request('https://carta.workers.dev/_api/check'), {
        DATABASE_URL: 'pglite://.carta/local',
      }),
    ).rejects.toThrow('Embedded PGlite is not allowed in production. Set DATABASE_URL to a PostgreSQL URL.')
  })

  it('prefers HYPERDRIVE over DATABASE_URL, scopes request db context, and resolves fallback auth origins', async () => {
    expect(hasRequestDb()).toBe(false)

    const waitUntilPromises: Promise<unknown>[] = []
    const customWorker = createCloudflareWorker(() => {
      const target = getDatabaseTarget()
      const scoped = hasRequestDb()
      const db = getDb()
      return Response.json({
        scoped,
        target: target.kind === 'postgres' ? target.connectionString : target.directory,
        sameDbWithinRequest: getDb() === db,
      })
    })

    const hyperdriveUrl = 'postgresql://hyper:pass@hyperdrive.internal:5432/appdb'
    const directUrl = 'postgresql://direct:pass@neon.example.com:5432/directdb'
    const response = await customWorker.fetch(
      new Request('https://carta.workers.dev/_api/inspect'),
      {
        HYPERDRIVE: { connectionString: hyperdriveUrl },
        DATABASE_URL: directUrl,
      },
      {
        waitUntil(promise) {
          waitUntilPromises.push(promise)
        },
      },
    )

    expect(await response.json()).toEqual({
      scoped: true,
      target: hyperdriveUrl,
      sameDbWithinRequest: true,
    })
    expect(hasRequestDb()).toBe(false)
    expect(waitUntilPromises).toHaveLength(1)
    await Promise.all(waitUntilPromises)

    expect(resolveAuthOrigins({}, 'https://carta.workers.dev')).toEqual({
      baseURL: 'https://carta.workers.dev',
      trustedOrigins: ['https://carta.workers.dev'],
    })

    expect(resolveAuthOrigins({
      BETTER_AUTH_URL: 'https://auth.example.com',
      APP_ORIGIN: 'https://app.example.com',
    }, 'https://carta.workers.dev')).toEqual({
      baseURL: 'https://auth.example.com',
      trustedOrigins: ['https://app.example.com', 'https://carta.workers.dev'],
    })
  })

  it('projects storedAsset URLs under the mounted Worker origin and base path', async () => {
    const customWorker = createCloudflareWorker(() => {
      const asset = storedAsset('uploads/file.txt')
      return Response.json({ url: asset.url })
    })

    const response = await customWorker.fetch(
      new Request('https://app.example.workers.dev/_api/files/preview'),
      {},
    )

    expect(await response.json()).toEqual({
      url: 'https://app.example.workers.dev/_api/files/object?key=uploads%2Ffile.txt',
    })
  })

  it('refuses local:// storage in production and production bundle mode', async () => {
    const previousNodeEnv = process.env.NODE_ENV
    const previousBundle = process.env.CARTA_PRODUCTION_BUNDLE
    const previousEndpoint = process.env.S3_ENDPOINT
    const previousBucket = process.env.S3_BUCKET
    try {
      process.env.S3_ENDPOINT = 'local://.local/storage'
      process.env.S3_BUCKET = 'carta-dev'

      process.env.NODE_ENV = 'production'
      delete process.env.CARTA_PRODUCTION_BUNDLE
      expect(() => getStorageTarget()).toThrow(
        'Local file storage is not allowed in production. Configure S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY, and S3_SECRET_KEY.',
      )

      delete process.env.NODE_ENV
      process.env.CARTA_PRODUCTION_BUNDLE = '1'
      expect(() => getStorageTarget()).toThrow(
        'Local file storage is not allowed in production. Configure S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY, and S3_SECRET_KEY.',
      )
    } finally {
      if (previousNodeEnv === undefined) delete process.env.NODE_ENV
      else process.env.NODE_ENV = previousNodeEnv
      if (previousBundle === undefined) delete process.env.CARTA_PRODUCTION_BUNDLE
      else process.env.CARTA_PRODUCTION_BUNDLE = previousBundle
      if (previousEndpoint === undefined) delete process.env.S3_ENDPOINT
      else process.env.S3_ENDPOINT = previousEndpoint
      if (previousBucket === undefined) delete process.env.S3_BUCKET
      else process.env.S3_BUCKET = previousBucket
    }
  })
})
