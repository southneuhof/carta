import { AsyncLocalStorage } from 'node:async_hooks'
import { z } from 'zod/v4'

export const uploadKeyPattern = /^uploads\/[a-z0-9-]+(?:\.[a-z0-9]{1,16})?$/
export const uploadKey = z.string().trim().regex(uploadKeyPattern, 'File must use an uploaded file.')

export const storedAssetSchema = z.object({
  kind: z.literal('file'),
  id: uploadKey,
  url: z.string().url(),
  name: z.string().min(1),
  mimeType: z.string().optional(),
  size: z.number().nonnegative().optional(),
  updatedAt: z.string().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
}).strict()

export type StoredAsset = z.output<typeof storedAssetSchema>
export type StoredAssetMetadata = { size?: number; updatedAt?: string | Date; metadata?: Record<string, unknown> }

const mimeTypes: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  pdf: 'application/pdf',
  txt: 'text/plain',
}

export interface AssetRequestContext {
  url: string
  basePath: string
}

const requestUrlStorage = new AsyncLocalStorage<AssetRequestContext>()

export function mimeTypeForKey(key: string): string | undefined {
  const name = key.split('/').pop() ?? ''
  const dot = name.lastIndexOf('.')
  if (dot <= 0 || dot === name.length - 1) return undefined
  return mimeTypes[name.slice(dot + 1).toLowerCase()]
}

export function hasAssetRequestUrl(): boolean {
  return requestUrlStorage.getStore() !== undefined
}

export function getAssetRequestContext(): AssetRequestContext | undefined {
  return requestUrlStorage.getStore()
}

export function getAssetRequestOrigin(): string | undefined {
  const store = requestUrlStorage.getStore()
  return store ? new URL(store.url).origin : undefined
}

export function runWithAssetRequestUrl<T>(
  url: string,
  callback: () => T | Promise<T>,
  options?: { basePath?: string },
) {
  return requestUrlStorage.run({ url, basePath: options?.basePath ?? '' }, callback)
}

export function storedAsset(key: string, metadata: StoredAssetMetadata = {}): StoredAsset {
  const id = uploadKey.parse(key)
  const name = id.split('/').pop() || id
  const mimeType = mimeTypeForKey(id)
  const store = requestUrlStorage.getStore()
  if (!store) throw new Error('Stored asset projection requires an active request URL.')
  const url = new URL(`${store.basePath}/files/object`, store.url)
  url.searchParams.set('key', id)
  return storedAssetSchema.parse({
    kind: 'file',
    id,
    url: url.toString(),
    name,
    ...(mimeType ? { mimeType } : {}),
    ...(metadata.size !== undefined ? { size: metadata.size } : {}),
    ...(metadata.updatedAt !== undefined ? { updatedAt: metadata.updatedAt instanceof Date ? metadata.updatedAt.toISOString() : metadata.updatedAt } : {}),
    ...(metadata.metadata !== undefined ? { metadata: metadata.metadata } : {}),
  })
}

export function projectImage<T extends { image: string | null }>(record: T) {
  const { image } = record
  return { ...record, image: image !== null && uploadKeyPattern.test(image.trim()) ? storedAsset(image) : image }
}
