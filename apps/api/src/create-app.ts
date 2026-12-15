import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { consoleLogger, installSprindle, requestContext, sprindleNotFound, type FileRouteManifest } from '@southneuhof/sprindle/hono'
import { pgAdapter } from '@southneuhof/sprindle/pg'
import { getDb } from './db'
import { onError } from './unique-violation'
import { auditStamp } from './audit'
import { runWithAssetRequestUrl } from './storage/assets'

export function createApp(manifest: FileRouteManifest) {
  return installSprindle(
    new Hono()
      .onError(onError)
      .notFound(sprindleNotFound)
      .use('*', requestContext())
      .use('*', async (c, next) => { await runWithAssetRequestUrl(c.req.url, next) })
      .use('*', cors({
        origin: (origin) => origin,
        allowHeaders: ['Content-Type', 'Authorization'],
        allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        exposeHeaders: ['Set-Cookie', 'Content-Disposition'],
        credentials: true,
        maxAge: 86400,
      })),
    manifest,
    { adapter: pgAdapter(getDb), context: { manifest }, logger: consoleLogger, dataWrite: auditStamp },
  )
}
