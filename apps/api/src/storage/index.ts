import { basename, dirname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createS3Driver, type ListObjectsResult, type S3StorageConfig } from './s3.ts'

export type { ListObjectsResult } from './s3.ts'

export interface S3StorageTarget extends S3StorageConfig {
  kind: 's3'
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

export interface StorageDriver {
  createPresignedUpload(options: { key: string; contentType: string }): Promise<{ url: string; expiresIn: number }>
  createPresignedDownload(key: string): Promise<{ url: string; expiresIn: number }>
  listObjects(prefix: string, continuationToken?: string): Promise<ListObjectsResult>
  deleteObject(key: string): Promise<void>
  headBucket(signal: AbortSignal): Promise<void>
}

const workspaceRoot = import.meta.url ? resolve(dirname(fileURLToPath(import.meta.url)), '../../../..') : '/'
const PRODUCTION_LOCAL_ERROR = 'Local file storage is not allowed in production. Configure S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY, and S3_SECRET_KEY.'

let cachedS3: { cacheKey: string; config: S3StorageConfig } | undefined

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
    if (!rawPath || !rawPath.trim() || rawPath.includes('?') || rawPath.includes('#') || rawPath.includes('\0')) {
      throw new Error('S3_ENDPOINT for local storage must name a local directory path without query or fragment.')
    }
    const rawName = basename(rawPath)
    const directory = resolve(baseDir, rawPath)
    const dirName = basename(directory)
    if (!rawName || rawName === '.' || rawName === '..' || !dirName || dirName === '.' || dirName === '..') {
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
    throw new Error(PRODUCTION_LOCAL_ERROR)
  }
}

export function getStorageTarget(
  env: Record<string, string | undefined> = process.env,
  baseDir?: string,
): StorageTarget {
  const target = parseStorageTarget(
    { endpoint: env.S3_ENDPOINT, bucket: env.S3_BUCKET, accessKey: env.S3_ACCESS_KEY, secretKey: env.S3_SECRET_KEY },
    baseDir,
  )
  assertStorageAllowed(target)
  return target
}

async function getDriver(target: StorageTarget = getStorageTarget()): Promise<StorageDriver> {
  if (target.kind === 'local') {
    if (process.env.CARTA_PRODUCTION_BUNDLE !== '1') {
      return (await import('./local.ts')).createLocalDriver(target)
    }
    throw new Error(PRODUCTION_LOCAL_ERROR)
  }
  const cacheKey = `${target.key}\0${target.accessKey}\0${target.secretKey}`
  if (cachedS3?.cacheKey !== cacheKey) {
    cachedS3 = { cacheKey, config: { endpoint: target.endpoint, bucket: target.bucket, accessKey: target.accessKey, secretKey: target.secretKey } }
  }
  return createS3Driver(cachedS3.config)
}

export const createPresignedUpload = async (options: { key: string; contentType: string }) =>
  (await getDriver()).createPresignedUpload(options)

export const createPresignedDownload = async (key: string) =>
  (await getDriver()).createPresignedDownload(key)

export const listObjects = async (prefix: string, continuationToken?: string): Promise<ListObjectsResult> =>
  (await getDriver()).listObjects(prefix, continuationToken)

export const deleteObject = async (key: string): Promise<void> =>
  (await getDriver()).deleteObject(key)

export const headBucket = async (signal = AbortSignal.timeout(15_000), target?: StorageTarget): Promise<void> =>
  (await getDriver(target)).headBucket(signal)
