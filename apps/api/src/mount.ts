import { runWithAssetRequestUrl } from './storage/assets'

export const API_BASE_PATH = '/_api'

interface NodeRequestInit extends RequestInit {
  duplex?: 'half'
}

function firstHeader(headers: Headers, name: string): string | undefined {
  return headers.get(name)?.split(',')[0]?.trim() || undefined
}

function resolvePublicOrigin(request: Request, rawUrl: URL): string {
  const proto = firstHeader(request.headers, 'x-forwarded-proto')?.toLowerCase()
  const protocol = proto === 'http' || proto === 'https' ? `${proto}:` : rawUrl.protocol
  const headerHost = firstHeader(request.headers, 'x-forwarded-host') ?? firstHeader(request.headers, 'host')
  const host = headerHost && !/[\s/?#]/.test(headerHost) ? headerHost : rawUrl.host
  try {
    return new URL(`${protocol}//${host}`).origin
  } catch {
    return rawUrl.origin
  }
}

export function createMountedFetch(
  fetchHandler: (request: Request) => Response | Promise<Response>,
  options?: { pathParam?: string },
) {
  return async (request: Request): Promise<Response> => {
    const rawUrl = new URL(request.url)
    const origin = resolvePublicOrigin(request, rawUrl)
    const searchParams = new URLSearchParams(rawUrl.searchParams)

    let internalPath: string
    if (options?.pathParam && searchParams.has(options.pathParam)) {
      internalPath = '/' + (searchParams.get(options.pathParam) ?? '').replace(/^\/+/, '')
      searchParams.delete(options.pathParam)
    } else if (rawUrl.pathname === API_BASE_PATH || rawUrl.pathname.startsWith(`${API_BASE_PATH}/`)) {
      internalPath = rawUrl.pathname.slice(API_BASE_PATH.length) || '/'
    } else {
      internalPath = rawUrl.pathname
    }

    const query = searchParams.toString()
    const suffix = query ? `?${query}` : ''
    const method = request.method.toUpperCase()
    const init: NodeRequestInit = { method: request.method, headers: new Headers(request.headers) }
    if (method !== 'GET' && method !== 'HEAD' && request.body !== null) {
      init.body = request.body
      init.duplex = 'half'
    }

    const mountedRequest = new Request(`${origin}${internalPath}${suffix}`, init)
    const publicUrl = `${origin}${API_BASE_PATH}${internalPath}${suffix}`
    return runWithAssetRequestUrl(publicUrl, () => fetchHandler(mountedRequest), { basePath: API_BASE_PATH })
  }
}
