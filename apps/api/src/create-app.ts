import { Hono, type Context } from 'hono'
import { cors } from 'hono/cors'
import { getTableColumns } from 'drizzle-orm'
import type { PgTable } from 'drizzle-orm/pg-core'
import { compileOpenApi, isZodError, validationError, zodErrorIssues, type DataWriteHook } from '@southneuhof/sprindle'
import { consoleLogger, installSprindle, requestContext, sprindleNotFound, sprindleOnError, type FileRouteManifest } from '@southneuhof/sprindle/hono'
import { pgAdapter } from '@southneuhof/sprindle/pg'
import { getDb } from './db'
import { requireOrgIdentity } from './identity'
import { assetRequestContext } from './storage/assets'

export const compileApiContract = (manifest: FileRouteManifest) => compileOpenApi(manifest, { title: 'Carta API', version: '0.0.0' })

export async function onError(error: Error, c: Context) {
  for (let current: unknown = error; current instanceof Error; current = (current as { cause?: unknown }).cause) {
    if ((current as { code?: unknown }).code === '23505') {
      const stripped = ((current as { constraint?: string }).constraint ?? '').replace(/_(?:unique|key)$/, '')
      const column = stripped.includes('_') ? stripped.slice(stripped.indexOf('_') + 1) : stripped
      return sprindleOnError(validationError(column ? `${column.replace(/_/g, ' ')} must be unique.` : 'The value already exists.'), c)
    }
  }
  return sprindleOnError(isZodError(error) ? validationError(zodErrorIssues(error)) : error, c)
}

export const auditStamp = (): DataWriteHook => async ({ c, entity, identity, operation }) => {
  const { userId } = await requireOrgIdentity({ c, identity })
  const cols = getTableColumns(entity.table as PgTable)
  const timestamp = new Date().toISOString()
  return {
    ...('updatedByUserId' in cols ? { updatedByUserId: userId } : {}),
    ...('updatedAt' in cols ? { updatedAt: timestamp } : {}),
    ...(operation === 'create' && 'createdByUserId' in cols ? { createdByUserId: userId } : {}),
    ...(operation === 'create' && 'createdAt' in cols ? { createdAt: timestamp } : {}),
  }
}

export function createApp(manifest: FileRouteManifest) {
  return installSprindle(
    new Hono().onError(onError).notFound(sprindleNotFound).use('*', requestContext()).use('*', assetRequestContext()).use('*', cors({
      origin: (origin) => origin,
      allowHeaders: ['Content-Type', 'Authorization'],
      allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      exposeHeaders: ['Set-Cookie', 'Content-Disposition'],
      credentials: true,
      maxAge: 86400,
    })),
    manifest,
    { adapter: pgAdapter(getDb), context: { manifest }, logger: consoleLogger, dataWrite: auditStamp() },
  )
}
