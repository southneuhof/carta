import { AsyncLocalStorage } from 'node:async_hooks'
import type { Context, MiddlewareHandler } from 'hono'
import { uploadKey, uploadKeyPattern, storedAssetSchema, type StoredAsset } from '../schema'

export type StoredAssetMetadata = { size?: number; updatedAt?: string | Date; metadata?: Record<string, unknown> }
const requestUrlStorage = new AsyncLocalStorage<string>()

export const assetRequestContext = (): MiddlewareHandler => async (c: Context, next: () => Promise<void>) => {
  await requestUrlStorage.run(c.req.url, next)
}

export const runWithAssetRequestUrl = <T>(url: string, callback: () => T | Promise<T>) => requestUrlStorage.run(url, callback)

export const MIME_BY_EXTENSION: Readonly<Record<string, string>> = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif',
  webp: 'image/webp', svg: 'image/svg+xml', pdf: 'application/pdf', txt: 'text/plain',
}

export function storedAsset(key: string, metadata: StoredAssetMetadata = {}): StoredAsset {
  const id = uploadKey.parse(key)
  const name = id.split('/').pop() || id
  const requestUrl = requestUrlStorage.getStore()
  if (!requestUrl) throw new Error('Stored asset projection requires an active request URL.')
  const url = new URL('/files/object', requestUrl)
  url.searchParams.set('key', id)
  const mimeType = MIME_BY_EXTENSION[name.split('.').pop()?.toLowerCase() ?? '']
  return storedAssetSchema.parse({
    kind: 'file',
    id,
    url: url.toString(),
    name,
    ...(mimeType ? { mimeType } : {}),
    ...(metadata.size === undefined ? {} : { size: metadata.size }),
    ...(metadata.updatedAt === undefined ? {} : { updatedAt: metadata.updatedAt instanceof Date ? metadata.updatedAt.toISOString() : metadata.updatedAt }),
    ...(metadata.metadata === undefined ? {} : { metadata: metadata.metadata }),
  })
}

export function projectImage<T extends { image: string | null }>(record: T) {
  const { image } = record
  return { ...record, image: image !== null && uploadKeyPattern.test(image.trim()) ? storedAsset(image) : image }
}
