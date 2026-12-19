import { createHmac, timingSafeEqual } from 'node:crypto'
import { access, constants, mkdir, readdir, readFile, rm, rmdir, stat, writeFile } from 'node:fs/promises'
import { dirname, resolve, sep } from 'node:path'
import type { Context } from 'hono'
import { getAssetRequestContext, mimeTypeForKey, uploadKeyPattern } from './assets.ts'
import { getStorageTarget, type ListObjectsResult, type LocalStorageTarget, type StorageDriver } from './index.ts'

export const LOCAL_STORAGE_PATH = '/_local-storage/object'
const PRESIGNED_URL_EXPIRES_IN = 15 * 60

function sign(method: 'GET' | 'PUT', bucket: string, key: string, contentType: string, expiresAt: number): string {
  const secret = process.env.BETTER_AUTH_SECRET?.trim()
  if (!secret) throw new Error('BETTER_AUTH_SECRET is required for local storage.')
  return createHmac('sha256', secret).update(`${method}\n${bucket}\n${key}\n${contentType}\n${expiresAt}`).digest('hex')
}

function verify(method: 'GET' | 'PUT', bucket: string, key: string, contentType: string, expiresAt: number, sig: string): boolean {
  if (!/^[0-9a-f]{64}$/.test(sig)) return false
  return timingSafeEqual(Buffer.from(sig, 'hex'), Buffer.from(sign(method, bucket, key, contentType, expiresAt), 'hex'))
}

function resolveObjectPath(target: LocalStorageTarget, key: string): string {
  if (!key || key.startsWith('/') || key.endsWith('/') || key.includes('\\') || key.includes('\0')) {
    throw new Error('Local storage object key is invalid.')
  }
  const segments = key.split('/')
  if (segments.some((segment) => !segment || segment === '.' || segment === '..')) {
    throw new Error('Local storage object key is invalid.')
  }
  const filePath = resolve(target.bucketDirectory, ...segments)
  const prefix = target.bucketDirectory.endsWith(sep) ? target.bucketDirectory : `${target.bucketDirectory}${sep}`
  if (!filePath.startsWith(prefix)) throw new Error('Local storage object key escapes the bucket directory.')
  return filePath
}

function buildSignedUrl(target: LocalStorageTarget, method: 'GET' | 'PUT', key: string, contentType?: string) {
  resolveObjectPath(target, key)
  const context = getAssetRequestContext()
  const originUrl = context?.url ?? process.env.BETTER_AUTH_URL?.trim()
  if (!originUrl) throw new Error('Local storage URL generation requires an active request URL.')
  const expiresAt = Math.floor(Date.now() / 1000) + PRESIGNED_URL_EXPIRES_IN
  const url = new URL(`${context?.basePath ?? ''}${LOCAL_STORAGE_PATH}`, originUrl)
  url.searchParams.set('key', key)
  if (contentType !== undefined) url.searchParams.set('contentType', contentType)
  url.searchParams.set('exp', String(expiresAt))
  url.searchParams.set('sig', sign(method, target.bucket, key, contentType ?? '', expiresAt))
  return { url: url.toString(), expiresIn: PRESIGNED_URL_EXPIRES_IN }
}

async function listLocalObjects(target: LocalStorageTarget, prefix: string): Promise<ListObjectsResult> {
  if (prefix.includes('\\') || prefix.includes('\0') || prefix.startsWith('/')) {
    throw new Error('Local storage prefix is invalid.')
  }
  const lastSlash = prefix.lastIndexOf('/')
  const dirPrefix = lastSlash >= 0 ? prefix.slice(0, lastSlash + 1) : ''
  const namePrefix = lastSlash >= 0 ? prefix.slice(lastSlash + 1) : prefix
  const dirSegments = dirPrefix ? dirPrefix.slice(0, -1).split('/') : []
  if (dirSegments.some((s) => !s || s === '.' || s === '..') || namePrefix === '.' || namePrefix === '..') {
    throw new Error('Local storage prefix is invalid.')
  }

  const searchDir = dirSegments.length ? resolve(target.bucketDirectory, ...dirSegments) : target.bucketDirectory
  let entries
  try {
    entries = await readdir(searchDir, { withFileTypes: true })
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code
    if (code === 'ENOENT' || code === 'ENOTDIR') return {}
    throw error
  }

  const contents: NonNullable<ListObjectsResult['Contents']> = []
  const commonPrefixes: NonNullable<ListObjectsResult['CommonPrefixes']> = []
  for (const entry of entries) {
    if (entry.name.startsWith('.') || (namePrefix && !entry.name.startsWith(namePrefix))) continue
    if (entry.isFile()) {
      const info = await stat(resolve(searchDir, entry.name)).catch((error: NodeJS.ErrnoException) => {
        if (error.code === 'ENOENT') return undefined
        throw error
      })
      if (info) contents.push({ Key: `${dirPrefix}${entry.name}`, LastModified: info.mtime, Size: info.size })
    } else if (entry.isDirectory()) {
      commonPrefixes.push({ Prefix: `${dirPrefix}${entry.name}/` })
    }
  }

  contents.sort((a, b) => (a.Key! < b.Key! ? -1 : a.Key! > b.Key! ? 1 : 0))
  commonPrefixes.sort((a, b) => (a.Prefix! < b.Prefix! ? -1 : a.Prefix! > b.Prefix! ? 1 : 0))
  return {
    ...(contents.length ? { Contents: contents } : {}),
    ...(commonPrefixes.length ? { CommonPrefixes: commonPrefixes } : {}),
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

export function createLocalDriver(target: LocalStorageTarget): StorageDriver {
  return {
    createPresignedUpload: async ({ key, contentType }) => buildSignedUrl(target, 'PUT', key, contentType),
    createPresignedDownload: async (key) => buildSignedUrl(target, 'GET', key),
    listObjects: (prefix) => listLocalObjects(target, prefix),
    deleteObject: async (key) => {
      const filePath = resolveObjectPath(target, key)
      await rm(filePath, { force: true })
      await pruneEmptyParents(filePath, target.bucketDirectory)
    },
    headBucket: async () => {
      await mkdir(target.bucketDirectory, { recursive: true })
      await access(target.bucketDirectory, constants.W_OK)
    },
  }
}

export async function handleLocalStorageRequest(c: Context): Promise<Response> {
  if (!process.env.S3_ENDPOINT?.trim()) return c.json({ error: 'not_found' }, 404)
  const target = getStorageTarget()
  if (target.kind !== 'local') return c.json({ error: 'not_found' }, 404)

  const method = c.req.method
  if (method !== 'GET' && method !== 'PUT') return c.json({ error: 'forbidden' }, 403)

  const key = c.req.query('key') ?? ''
  const expRaw = c.req.query('exp') ?? ''
  const sig = c.req.query('sig') ?? ''
  const signedContentType = method === 'PUT' ? (c.req.query('contentType') ?? '') : ''

  if (!key || !uploadKeyPattern.test(key) || !/^\d+$/.test(expRaw) || !sig || (method === 'PUT' && !signedContentType)) {
    return c.json({ error: 'forbidden' }, 403)
  }

  let filePath: string
  try {
    filePath = resolveObjectPath(target, key)
  } catch {
    return c.json({ error: 'forbidden' }, 403)
  }

  const exp = Number(expRaw)
  if (!Number.isSafeInteger(exp) || exp < Math.floor(Date.now() / 1000) || !verify(method, target.bucket, key, signedContentType, exp, sig)) {
    return c.json({ error: 'forbidden' }, 403)
  }

  if (method === 'PUT') {
    if (c.req.header('content-type')?.trim() !== signedContentType) {
      return c.json({ error: 'invalid_content_type' }, 400)
    }
    const bytes = Buffer.from(await c.req.arrayBuffer())
    await mkdir(dirname(filePath), { recursive: true })
    await writeFile(filePath, bytes)
    return c.body(null, 200)
  }

  try {
    const bytes = await readFile(filePath)
    return new Response(new Uint8Array(bytes), {
      status: 200,
      headers: {
        'Content-Type': mimeTypeForKey(key) ?? 'application/octet-stream',
        'Content-Length': String(bytes.byteLength),
        'Cache-Control': 'private, max-age=600',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return c.json({ error: 'not_found' }, 404)
    throw error
  }
}
