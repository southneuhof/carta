import { runWithAssetRequestUrl } from './storage/assets'

export interface MountConfig {
  basePath: string
  pathParam?: string
}

export interface MountedRequest {
  request: Request
  publicUrl: string
  basePath: string
}

interface NodeRequestInit extends RequestInit {
  duplex?: 'half'
}

export function normalizeBasePath(value?: string): string {
  const trimmed = value?.trim() ?? ''
  if (!trimmed || trimmed === '/') return ''
  if (!trimmed.startsWith('/')) throw new Error('Base path must start with "/".')
  if (trimmed.includes('?') || trimmed.includes('#') || trimmed.includes('//')) {
    throw new Error('Base path contains invalid characters.')
  }
  const stripped = trimmed.replace(/\/+$/, '')
  if (stripped.split('/').includes('..')) throw new Error('Base path must not contain ".." segments.')
  return stripped
}

function firstHeaderValue(headers: Headers, name: string): string | undefined {
  const value = headers.get(name)
  if (!value) return undefined
  const first = value.split(',')[0]?.trim()
  return first || undefined
}

function resolvePublicOrigin(request: Request, rawUrl: URL): string {
  const forwardedProto = firstHeaderValue(request.headers, 'x-forwarded-proto')?.toLowerCase()
  const protocol = forwardedProto === 'http' || forwardedProto === 'https' ? `${forwardedProto}:` : rawUrl.protocol
  const headerHost = firstHeaderValue(request.headers, 'x-forwarded-host') ?? firstHeaderValue(request.headers, 'host')
  const host = headerHost && !/[\s/?#]/.test(headerHost) ? headerHost : rawUrl.host
  try {
    return new URL(`${protocol}//${host}`).origin
  } catch {
    return rawUrl.origin
  }
}

export function resolveMountedRequest(request: Request, config: MountConfig): MountedRequest {
  const basePath = normalizeBasePath(config.basePath)
  const rawUrl = new URL(request.url)
  const origin = resolvePublicOrigin(request, rawUrl)
  const searchParams = new URLSearchParams(rawUrl.searchParams)

  let internalPath: string
  if (config.pathParam && searchParams.has(config.pathParam)) {
    const captured = searchParams.get(config.pathParam) ?? ''
    internalPath = '/' + captured.replace(/^\/+/, '')
    searchParams.delete(config.pathParam)
  } else if (basePath && (rawUrl.pathname === basePath || rawUrl.pathname.startsWith(`${basePath}/`))) {
    internalPath = rawUrl.pathname.slice(basePath.length) || '/'
  } else {
    internalPath = rawUrl.pathname
  }

  const query = searchParams.toString()
  const suffix = query ? `?${query}` : ''
  const internalUrl = `${origin}${internalPath}${suffix}`
  const publicUrl = `${origin}${basePath}${internalPath}${suffix}`
  const method = request.method.toUpperCase()
  const init: NodeRequestInit = {
    method: request.method,
    headers: new Headers(request.headers),
  }
  if (method !== 'GET' && method !== 'HEAD' && request.body !== null) {
    init.body = request.body
    init.duplex = 'half'
  }

  return {
    request: new Request(internalUrl, init),
    publicUrl,
    basePath,
  }
}

export function createMountedFetch(
  fetchHandler: (request: Request) => Response | Promise<Response>,
  config: MountConfig,
) {
  const normalizedConfig: MountConfig = {
    ...config,
    basePath: normalizeBasePath(config.basePath),
  }
  return async (request: Request): Promise<Response> => {
    const mounted = resolveMountedRequest(request, normalizedConfig)
    return runWithAssetRequestUrl(mounted.publicUrl, () => fetchHandler(mounted.request), { basePath: mounted.basePath })
  }
}
