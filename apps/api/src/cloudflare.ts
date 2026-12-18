import { app } from './app'
import { runWithRequestDb } from './db'
import { createMountedFetch, normalizeBasePath } from './mount'

export interface CloudflareHyperdriveBinding {
  connectionString: string
}

export interface CloudflareAssetsBinding {
  fetch(request: Request): Response | Promise<Response>
}

export interface CloudflareEnv {
  ASSETS?: CloudflareAssetsBinding
  HYPERDRIVE?: CloudflareHyperdriveBinding
  DATABASE_URL?: string
  CARTA_API_BASE_PATH?: string
}

export interface CloudflareExecutionContext {
  waitUntil(promise: Promise<unknown>): void
}

export function createCloudflareWorker(
  fetchHandler: (request: Request) => Response | Promise<Response> = app.fetch,
) {
  return {
    async fetch(
      request: Request,
      env: CloudflareEnv = {},
      ctx?: CloudflareExecutionContext,
    ): Promise<Response> {
      const basePath = normalizeBasePath(env.CARTA_API_BASE_PATH ?? process.env.CARTA_API_BASE_PATH ?? '/_api')
      const pathname = new URL(request.url).pathname
      if (basePath && pathname !== basePath && !pathname.startsWith(`${basePath}/`)) {
        return env.ASSETS ? env.ASSETS.fetch(request) : new Response('Not Found', { status: 404 })
      }
      const connectionString = env.HYPERDRIVE?.connectionString ?? env.DATABASE_URL ?? process.env.DATABASE_URL
      const mountedFetch = createMountedFetch(fetchHandler, { basePath })
      return runWithRequestDb(
        connectionString,
        () => mountedFetch(request),
        { waitUntil: ctx ? (promise) => ctx.waitUntil(promise) : undefined },
      )
    },
  }
}

export default createCloudflareWorker()
