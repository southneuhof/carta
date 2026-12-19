import { getTableColumns } from 'drizzle-orm'
import type { PgTable } from 'drizzle-orm/pg-core'
import { Hono, type Context } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { cors } from 'hono/cors'
import { HttpError, isZodError, validationError, zodErrorIssues, type DataWriteHook } from '@southneuhof/sprindle'
import { consoleLogger, installSprindle, requestContext, sprindleNotFound, sprindleOnError, type FileRouteManifest } from '@southneuhof/sprindle/hono'
import { pgAdapter } from '@southneuhof/sprindle/pg'
import { manifest } from '../.sprindle/routes.js'
import { getDb } from './db'
import { requireOrgIdentity } from './identity'
import { hasAssetRequestUrl, runWithAssetRequestUrl } from './storage/assets'

export { runWithAssetRequestUrl, storedAsset } from './storage/assets'

function findPgError(error: unknown): { code: '23505' | '23503' | '23001'; constraint?: string } | undefined {
  for (let current: unknown = error; current instanceof Error; current = current.cause) {
    const candidate = current as { code?: unknown; constraint?: unknown }
    if (candidate.code === '23505' || candidate.code === '23503' || candidate.code === '23001') {
      return {
        code: candidate.code,
        constraint: typeof candidate.constraint === 'string' ? candidate.constraint : undefined,
      }
    }
  }
  return undefined
}

async function onError(error: Error, c: Context) {
  const pgError = findPgError(error)
  if (pgError?.code === '23505') {
    const column = (pgError.constraint ?? '').replace(/_(?:unique|key)$/, '').split('_').pop()
    return sprindleOnError(new HttpError(409, 'conflict', {
      message: column ? `${column} must be unique.` : 'The value already exists.',
      cause: error,
    }), c)
  }
  if (pgError?.code === '23503' || pgError?.code === '23001') {
    return sprindleOnError(new HttpError(409, 'in_use', {
      message: 'The record is referenced by another record.',
      cause: error,
    }), c)
  }
  return sprindleOnError(isZodError(error) ? validationError(zodErrorIssues(error)) : error, c)
}

const auditStamp: DataWriteHook = async ({ entity, identity, operation }) => {
  const { userId } = await requireOrgIdentity({ identity })
  const columns = getTableColumns(entity.table as PgTable)
  const timestamp = new Date().toISOString()
  const values: Record<string, unknown> = {}
  if ('updatedByUserId' in columns) values.updatedByUserId = userId
  if ('updatedAt' in columns) values.updatedAt = timestamp
  if (operation === 'create') {
    if ('createdByUserId' in columns) values.createdByUserId = userId
    if ('createdAt' in columns) values.createdAt = timestamp
  }
  return values
}

export function createApp(routes: FileRouteManifest) {
  const hono = new Hono()
    .onError(onError)
    .notFound(sprindleNotFound)
    .use('*', requestContext())
    .use('*', async (c, next) => {
      if (hasAssetRequestUrl()) {
        await next()
        return
      }
      await runWithAssetRequestUrl(c.req.url, next)
    })
    .use('*', cors({
      origin: (origin) => origin,
      allowHeaders: ['Content-Type', 'Authorization'],
      allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      exposeHeaders: ['Set-Cookie', 'Content-Disposition'],
      credentials: true,
      maxAge: 86400,
    }))

  if (process.env.CARTA_PRODUCTION_BUNDLE !== '1') {
    hono.on(
      ['GET', 'PUT'],
      '/_local-storage/object',
      bodyLimit({ maxSize: 25 * 1024 * 1024, onError: (c) => c.json({ error: 'payload_too_large' }, 413) }),
      async (c) => (await import('./storage/local')).handleLocalStorageRequest(c),
    )
  }

  return installSprindle(
    hono,
    routes,
    { adapter: pgAdapter(getDb), context: { manifest: routes }, logger: consoleLogger, dataWrite: auditStamp },
  )
}

export const routeManifest = manifest
export const app = createApp(manifest)
export type AppType = typeof app
export default app
