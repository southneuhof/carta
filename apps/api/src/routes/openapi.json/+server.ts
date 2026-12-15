import { createHash } from 'node:crypto'
import { forScope, type ScopeView } from '@southneuhof/sprindle'
import type { FileRouteManifest } from '@southneuhof/sprindle/hono'
import { z } from 'zod/v4'
import { compileApiContract } from '../../create-app'

const { defineRoute } = forScope<ScopeView<{ manifest: FileRouteManifest }>>()
const documents = new WeakMap<FileRouteManifest, { body: string; etag: string }>()

export const GET = defineRoute({
  response: {
    schema: z.object({
      openapi: z.literal('3.1.0'),
      info: z.object({ title: z.string(), version: z.string() }),
      paths: z.record(z.string(), z.record(z.string(), z.unknown())),
      components: z.object({ schemas: z.record(z.string(), z.record(z.string(), z.unknown())) }),
    }),
    headers: { ETag: z.string(), 'Cache-Control': z.string() },
  },
  errors: { 304: z.void() },
  action: ({ c, context: { manifest } }): Response => {
    let doc = documents.get(manifest)
    if (!doc) {
      const body = JSON.stringify(compileApiContract(manifest))
      doc = { body, etag: `"${createHash('sha256').update(body).digest('hex')}"` }
      documents.set(manifest, doc)
    }
    const headers = { 'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400', 'Content-Type': 'application/json; charset=utf-8', ETag: doc.etag }
    if (c.req.header('If-None-Match')?.split(',').some((v) => { const t = v.trim(); return t === '*' || t.replace(/^W\//, '') === doc.etag })) {
      return new Response(null, { status: 304, headers })
    }
    return new Response(doc.body, { headers })
  },
})
