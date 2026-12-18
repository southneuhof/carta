import { basename, dirname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

export interface S3StorageTarget {
  kind: 's3'
  endpoint: URL
  bucket: string
  accessKey: string
  secretKey: string
  key: string
}

export interface LocalStorageTarget {
  kind: 'local'
  directory: string
  bucket: string
  bucketDirectory: string
  key: string
}

export type StorageTarget = S3StorageTarget | LocalStorageTarget

const workspaceRoot = import.meta.url ? resolve(dirname(fileURLToPath(import.meta.url)), '../../../..') : '/'

export function parseStorageTarget(
  config: { endpoint?: string; bucket?: string; accessKey?: string; secretKey?: string },
  baseDir: string = workspaceRoot,
): StorageTarget {
  const bucket = config.bucket?.trim() ?? ''
  if (!bucket) throw new Error('S3_BUCKET is required.')
  if (bucket === '.' || bucket === '..' || bucket.includes('\0') || /[/\\?#]/.test(bucket)) {
    throw new Error('S3_BUCKET must be a valid bucket name.')
  }

  const endpoint = config.endpoint?.trim() ?? ''
  if (!endpoint) throw new Error('S3_ENDPOINT is required.')

  if (endpoint.startsWith('local://')) {
    const rawPath = endpoint.slice('local://'.length)
    if (!rawPath || !rawPath.trim() || rawPath.startsWith('memory://') || rawPath.includes('?') || rawPath.includes('#') || rawPath.includes('\0')) {
      throw new Error('S3_ENDPOINT for local storage must name a local directory path without query or fragment.')
    }
    const rawName = basename(rawPath)
    if (!rawName || rawName === '.' || rawName === '..') {
      throw new Error('S3_ENDPOINT for local storage must name a storage directory.')
    }
    const directory = resolve(baseDir, rawPath)
    const dirName = basename(directory)
    if (!dirName || dirName === '.' || dirName === '..') {
      throw new Error('S3_ENDPOINT for local storage must name a storage directory.')
    }
    const bucketDirectory = resolve(directory, bucket)
    const prefix = directory.endsWith(sep) ? directory : `${directory}${sep}`
    if (!bucketDirectory.startsWith(prefix)) {
      throw new Error('S3_BUCKET must stay inside the local storage directory.')
    }
    return { kind: 'local', directory, bucket, bucketDirectory, key: `local:${bucketDirectory}` }
  }

  let url: URL
  try {
    url = new URL(endpoint)
  } catch {
    throw new Error('S3_ENDPOINT must be an HTTP, HTTPS, or local:// URL.')
  }
  if (!['http:', 'https:'].includes(url.protocol) || !url.hostname) {
    throw new Error('S3_ENDPOINT must use http, https, or local://.')
  }
  const accessKey = config.accessKey?.trim() ?? ''
  if (!accessKey) throw new Error('S3_ACCESS_KEY is required.')
  const secretKey = config.secretKey?.trim() ?? ''
  if (!secretKey) throw new Error('S3_SECRET_KEY is required.')

  const hostname = url.hostname.toLowerCase()
  const port = url.port || (url.protocol === 'https:' ? '443' : '80')
  const comparisonHost = ['localhost', '127.0.0.1', '[::1]'].includes(hostname) ? 'loopback' : hostname
  const pathname = url.pathname.replace(/\/+$/, '')
  const key = `s3:${url.protocol}//${comparisonHost}:${port}${pathname}/${bucket}`
  return { kind: 's3', endpoint: url, bucket, accessKey, secretKey, key }
}

export function assertStorageAllowed(target: StorageTarget): void {
  if (target.kind === 'local' && (process.env.NODE_ENV === 'production' || process.env.CARTA_PRODUCTION_BUNDLE === '1')) {
    throw new Error('Local file storage is not allowed in production. Configure S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY, and S3_SECRET_KEY.')
  }
}

export function getStorageTarget(
  env: Record<string, string | undefined> = process.env,
  baseDir?: string,
): StorageTarget {
  const target = parseStorageTarget(
    {
      endpoint: env.S3_ENDPOINT,
      bucket: env.S3_BUCKET,
      accessKey: env.S3_ACCESS_KEY,
      secretKey: env.S3_SECRET_KEY,
    },
    baseDir,
  )
  assertStorageAllowed(target)
  return target
}
