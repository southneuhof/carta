import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto'
import { access, constants, mkdir, readdir, readFile, rename, rm, rmdir, stat, writeFile } from 'node:fs/promises'
import { dirname, resolve, sep } from 'node:path'
import type { Context } from 'hono'
import { getAssetRequestContext, mimeTypeForKey, uploadKeyPattern } from './assets'
import type { ListObjectsResult } from './s3'
import { getStorageTarget, type LocalStorageTarget } from './target'

export const LOCAL_STORAGE_PATH = '/_local-storage/object'
const PRESIGNED_URL_EXPIRES_IN = 15 * 60
const MAX_UPLOAD_SIZE = 25 * 1024 * 1024
const META_DIR = '.carta-meta'
const MAX_LIST_KEYS = 1000

function getSigningSecret(): string {
  const secret = process.env.BETTER_AUTH_SECRET?.trim()
  if (!secret) throw new Error('BETTER_AUTH_SECRET is required for local storage.')
  return secret
}

function signPayload(
  method: 'GET' | 'PUT',
  bucket: string,
  key: string,
  contentType: string,
  expiresAt: number,
): string {
  const payload = `${method}\n${bucket}\n${key}\n${contentType}\n${expiresAt}`
  return createHmac('sha256', getSigningSecret()).update(payload).digest('hex')
}

function verifySignature(
  method: 'GET' | 'PUT',
  bucket: string,
  key: string,
  contentType: string,
  expiresAt: number,
  signature: string,
): boolean {
  if (!/^[0-9a-f]{64}$/.test(signature)) return false
  const expected = signPayload(method, bucket, key, contentType, expiresAt)
  return timingSafeEqual(Buffer.from(signature, 'hex'), Buffer.from(expected, 'hex'))
}

function bucketPrefixFor(target: LocalStorageTarget): string {
  return target.bucketDirectory.endsWith(sep) ? target.bucketDirectory : `${target.bucketDirectory}${sep}`
}

function resolveObjectPath(target: LocalStorageTarget, key: string): { filePath: string; metaPath: string } {
  if (!key || key.startsWith('/') || key.endsWith('/') || key.includes('\\') || key.includes('\0')) {
    throw new Error('Local storage object key is invalid.')
  }
  const segments = key.split('/')
  if (segments.some((segment) => !segment || segment === '.' || segment === '..') || segments[0] === META_DIR) {
    throw new Error('Local storage object key is invalid.')
  }
  const bucketPrefix = bucketPrefixFor(target)
  const filePath = resolve(target.bucketDirectory, ...segments)
  if (!filePath.startsWith(bucketPrefix)) {
    throw new Error('Local storage object key escapes the bucket directory.')
  }
  const metaRoot = resolve(target.bucketDirectory, META_DIR)
  const metaPath = `${resolve(metaRoot, ...segments)}.json`
  if (!metaPath.startsWith(`${metaRoot}${sep}`)) {
    throw new Error('Local storage metadata path escapes the metadata directory.')
  }
  return { filePath, metaPath }
}

function getLocalStorageUrlBase(): { originUrl: string; basePath: string } {
  const context = getAssetRequestContext()
  if (context) return { originUrl: context.url, basePath: context.basePath }
  const fallback = process.env.BETTER_AUTH_URL?.trim()
  if (fallback) return { originUrl: fallback, basePath: '' }
  throw new Error('Local storage URL generation requires an active request URL.')
}

function buildSignedUrl(
  target: LocalStorageTarget,
  method: 'GET' | 'PUT',
  key: string,
  contentType?: string,
): { url: string; expiresIn: number } {
  resolveObjectPath(target, key)
  const { originUrl, basePath } = getLocalStorageUrlBase()
  const expiresAt = Math.floor(Date.now() / 1000) + PRESIGNED_URL_EXPIRES_IN
  const signature = signPayload(method, target.bucket, key, contentType ?? '', expiresAt)
  const url = new URL(`${basePath}${LOCAL_STORAGE_PATH}`, originUrl)
  url.searchParams.set('key', key)
  if (contentType !== undefined) url.searchParams.set('contentType', contentType)
  url.searchParams.set('exp', String(expiresAt))
  url.searchParams.set('sig', signature)
  return { url: url.toString(), expiresIn: PRESIGNED_URL_EXPIRES_IN }
}

export async function createLocalPresignedUpload(
  target: LocalStorageTarget,
  { key, contentType }: { key: string; contentType: string },
): Promise<{ url: string; expiresIn: number }> {
  return buildSignedUrl(target, 'PUT', key, contentType)
}

export async function createLocalPresignedDownload(
  target: LocalStorageTarget,
  key: string,
): Promise<{ url: string; expiresIn: number }> {
  return buildSignedUrl(target, 'GET', key)
}

async function hasVisibleFile(dirPath: string): Promise<boolean> {
  let entries
  try {
    entries = await readdir(dirPath, { withFileTypes: true })
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false
    throw error
  }
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue
    if (entry.isFile()) return true
    if (entry.isDirectory() && (await hasVisibleFile(resolve(dirPath, entry.name)))) return true
  }
  return false
}

export async function listLocalObjects(
  target: LocalStorageTarget,
  prefix: string,
  continuationToken?: string,
): Promise<ListObjectsResult> {
  if (prefix.includes('\\') || prefix.includes('\0') || prefix.startsWith('/')) {
    throw new Error('Local storage prefix is invalid.')
  }
  const lastSlash = prefix.lastIndexOf('/')
  const dirPrefix = lastSlash >= 0 ? prefix.slice(0, lastSlash + 1) : ''
  const namePrefix = lastSlash >= 0 ? prefix.slice(lastSlash + 1) : prefix
  const dirSegments = dirPrefix ? dirPrefix.slice(0, -1).split('/') : []
  if (
    dirSegments.some((segment) => !segment || segment === '.' || segment === '..')
    || dirSegments[0] === META_DIR
    || namePrefix === '.'
    || namePrefix === '..'
    || namePrefix === META_DIR
  ) {
    throw new Error('Local storage prefix is invalid.')
  }

  const searchDir = dirSegments.length ? resolve(target.bucketDirectory, ...dirSegments) : target.bucketDirectory
  const bucketPrefix = bucketPrefixFor(target)
  if (searchDir !== target.bucketDirectory && !searchDir.startsWith(bucketPrefix)) {
    throw new Error('Local storage prefix escapes the bucket directory.')
  }

  let entries
  try {
    entries = await readdir(searchDir, { withFileTypes: true })
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code
    if (code === 'ENOENT' || code === 'ENOTDIR') return {}
    throw error
  }

  type ListItem =
    | { kind: 'file'; sortKey: string; key: string; size: number; lastModified: Date }
    | { kind: 'prefix'; sortKey: string; prefix: string }

  const items: ListItem[] = []
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue
    if (namePrefix && !entry.name.startsWith(namePrefix)) continue
    const fullPath = resolve(searchDir, entry.name)
    if (entry.isFile()) {
      try {
        const info = await stat(fullPath)
        const key = `${dirPrefix}${entry.name}`
        items.push({ kind: 'file', sortKey: key, key, size: info.size, lastModified: info.mtime })
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
      }
    } else if (entry.isDirectory()) {
      if (await hasVisibleFile(fullPath)) {
        const folderPrefix = `${dirPrefix}${entry.name}/`
        items.push({ kind: 'prefix', sortKey: folderPrefix, prefix: folderPrefix })
      }
    }
  }

  items.sort((left, right) => (left.sortKey < right.sortKey ? -1 : left.sortKey > right.sortKey ? 1 : 0))
  const filtered = continuationToken ? items.filter((item) => item.sortKey > continuationToken) : items
  const isTruncated = filtered.length > MAX_LIST_KEYS
  const page = isTruncated ? filtered.slice(0, MAX_LIST_KEYS) : filtered
  const nextToken = isTruncated ? page[page.length - 1]?.sortKey : undefined

  const contents: NonNullable<ListObjectsResult['Contents']> = []
  const commonPrefixes: NonNullable<ListObjectsResult['CommonPrefixes']> = []
  for (const item of page) {
    if (item.kind === 'file') {
      contents.push({ Key: item.key, LastModified: item.lastModified, Size: item.size })
    } else {
      commonPrefixes.push({ Prefix: item.prefix })
    }
  }

  return {
    ...(contents.length ? { Contents: contents } : {}),
    ...(commonPrefixes.length ? { CommonPrefixes: commonPrefixes } : {}),
    ...(nextToken ? { NextContinuationToken: nextToken } : {}),
    ...(isTruncated ? { IsTruncated: true } : {}),
  }
}

async function pruneEmptyParents(filePath: string, stopDir: string): Promise<void> {
  const stopPrefix = stopDir.endsWith(sep) ? stopDir : `${stopDir}${sep}`
  let current = dirname(filePath)
  while (current !== stopDir && current.startsWith(stopPrefix)) {
    try {
      await rmdir(current)
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code
      if (code === 'ENOENT' || code === 'ENOTEMPTY' || code === 'EEXIST') return
      throw error
    }
    current = dirname(current)
  }
}

export async function deleteLocalObject(target: LocalStorageTarget, key: string): Promise<void> {
  const { filePath, metaPath } = resolveObjectPath(target, key)
  await rm(filePath, { force: true })
  await rm(metaPath, { force: true })
  await pruneEmptyParents(filePath, target.bucketDirectory)
  await pruneEmptyParents(metaPath, target.bucketDirectory)
}

export async function headLocalBucket(target: LocalStorageTarget): Promise<void> {
  await mkdir(target.bucketDirectory, { recursive: true })
  await access(target.bucketDirectory, constants.W_OK)
}

export async function handleLocalStorageRequest(c: Context): Promise<Response> {
  if (!process.env.S3_ENDPOINT?.trim().startsWith('local://')) {
    return c.json({ error: 'not_found' }, 404)
  }
  const target = getStorageTarget()
  if (target.kind !== 'local') {
    return c.json({ error: 'not_found' }, 404)
  }

  const method = c.req.method
  if (method !== 'GET' && method !== 'PUT') {
    return c.json({ error: 'forbidden' }, 403)
  }

  const key = c.req.query('key') ?? ''
  const expRaw = c.req.query('exp') ?? ''
  const sig = c.req.query('sig') ?? ''
  const signedContentType = method === 'PUT' ? (c.req.query('contentType') ?? '') : ''

  if (!key || !uploadKeyPattern.test(key) || !/^\d+$/.test(expRaw) || !sig) {
    return c.json({ error: 'forbidden' }, 403)
  }
  if (method === 'PUT' && !signedContentType) {
    return c.json({ error: 'forbidden' }, 403)
  }

  let paths: { filePath: string; metaPath: string }
  try {
    paths = resolveObjectPath(target, key)
  } catch {
    return c.json({ error: 'forbidden' }, 403)
  }

  const exp = Number(expRaw)
  if (!Number.isSafeInteger(exp) || exp < Math.floor(Date.now() / 1000)) {
    return c.json({ error: 'forbidden' }, 403)
  }
  if (!verifySignature(method, target.bucket, key, signedContentType, exp, sig)) {
    return c.json({ error: 'forbidden' }, 403)
  }

  if (method === 'PUT') {
    const requestContentType = c.req.header('content-type')?.trim()
    if (requestContentType !== signedContentType) {
      return c.json({ error: 'invalid_content_type' }, 400)
    }

    const contentLengthHeader = c.req.header('content-length')?.trim()
    if (contentLengthHeader !== undefined && contentLengthHeader !== '') {
      const contentLength = Number(contentLengthHeader)
      if (!Number.isFinite(contentLength) || contentLength < 0) {
        return c.json({ error: 'invalid_content_length' }, 400)
      }
      if (contentLength > MAX_UPLOAD_SIZE) {
        return c.json({ error: 'payload_too_large' }, 413)
      }
    }

    const body = c.req.raw.body
    const chunks: Uint8Array[] = []
    let totalBytes = 0
    if (body) {
      const reader = body.getReader()
      try {
        for (;;) {
          const { done, value } = await reader.read()
          if (done) break
          totalBytes += value.byteLength
          if (totalBytes > MAX_UPLOAD_SIZE) {
            await reader.cancel()
            return c.json({ error: 'payload_too_large' }, 413)
          }
          chunks.push(value)
        }
      } finally {
        reader.releaseLock()
      }
    }

    const fileDir = dirname(paths.filePath)
    const metaDir = dirname(paths.metaPath)
    await mkdir(fileDir, { recursive: true })
    await mkdir(metaDir, { recursive: true })
    const tempFilePath = resolve(fileDir, `.tmp-${randomUUID()}`)
    const tempMetaPath = resolve(metaDir, `.tmp-${randomUUID()}`)
    try {
      await writeFile(tempFilePath, Buffer.concat(chunks, totalBytes))
      await writeFile(tempMetaPath, JSON.stringify({ contentType: signedContentType }))
      await rename(tempMetaPath, paths.metaPath)
      await rename(tempFilePath, paths.filePath)
    } catch (error) {
      await rm(tempFilePath, { force: true }).catch(() => {})
      await rm(tempMetaPath, { force: true }).catch(() => {})
      throw error
    }
    return c.body(null, 200)
  }

  let bytes: Buffer
  try {
    bytes = await readFile(paths.filePath)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return c.json({ error: 'not_found' }, 404)
    }
    throw error
  }

  let storedContentType: string | undefined
  try {
    const rawMeta = await readFile(paths.metaPath, 'utf8')
    const parsed = JSON.parse(rawMeta) as { contentType?: unknown }
    if (typeof parsed.contentType === 'string' && parsed.contentType.trim()) {
      storedContentType = parsed.contentType.trim()
    }
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code
    if (code !== 'ENOENT' && !(error instanceof SyntaxError)) throw error
  }

  const contentType = storedContentType ?? mimeTypeForKey(key) ?? 'application/octet-stream'
  return new Response(new Uint8Array(bytes), {
    status: 200,
    headers: {
      'Content-Type': contentType,
      'Content-Length': String(bytes.byteLength),
      'Cache-Control': 'private, max-age=600',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
