import { app } from './app'
import { runWithRequestDb } from './db'
import { API_BASE_PATH, createMountedFetch } from './mount'

export interface CloudflareEnv {
  ASSETS?: { fetch(request: Request): Response | Promise<Response> }
  HYPERDRIVE?: { connectionString: string }
  DATABASE_URL?: string
}

export function createCloudflareWorker(
  fetchHandler: (request: Request) => Response | Promise<Response> = app.fetch,
) {
  const mountedFetch = createMountedFetch(fetchHandler)
  return {
    async fetch(
      request: Request,
      env: CloudflareEnv = {},
      ctx?: { waitUntil(promise: Promise<unknown>): void },
    ): Promise<Response> {
      const pathname = new URL(request.url).pathname
      if (pathname !== API_BASE_PATH && !pathname.startsWith(`${API_BASE_PATH}/`)) {
        return env.ASSETS ? env.ASSETS.fetch(request) : new Response('Not Found', { status: 404 })
      }
      const connectionString = env.HYPERDRIVE?.connectionString ?? env.DATABASE_URL ?? process.env.DATABASE_URL
      return runWithRequestDb(
        connectionString,
        () => mountedFetch(request),
        { waitUntil: ctx ? (promise) => ctx.waitUntil(promise) : undefined },
      )
    },
  }
}

export default createCloudflareWorker()
