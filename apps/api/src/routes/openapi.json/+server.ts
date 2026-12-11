import { createHash } from 'node:crypto'
import { forScope, generateOpenApi, type ScopeView } from '@southneuhof/sprindle'
import type { FileRouteManifest } from '@southneuhof/sprindle/hono'

const { defineRoute } = forScope<ScopeView<{ manifest: FileRouteManifest }>>()
const documents = new WeakMap<FileRouteManifest, { body: string; etag: string }>()

export const GET = defineRoute({
  action: ({ c, context: { manifest } }): Response => {
    let document = documents.get(manifest)
    if (!document) {
      const body = JSON.stringify(generateOpenApi(manifest, { title: 'Carta API', version: '0.0.0' }))
      document = { body, etag: `"${createHash('sha256').update(body).digest('hex')}"` }
      documents.set(manifest, document)
    }
    const headers = {
      'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400',
      'Content-Type': 'application/json; charset=utf-8',
      ETag: document.etag,
    }
    const validators = c.req.header('If-None-Match')?.split(',')
    if (validators?.some((value) => {
      const tag = value.trim()
      return tag === '*' || tag.replace(/^W\//, '') === document.etag
    })) return new Response(null, { status: 304, headers })
    return new Response(document.body, { headers })
  },
})
