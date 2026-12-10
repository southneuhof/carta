import { AsyncLocalStorage } from 'node:async_hooks'
import type { Context, MiddlewareHandler } from 'hono'
import { z } from 'zod/v4'
import { uploadKey, uploadKeyPattern, storedAssetSchema, type StoredAsset } from '../schema'

export type StoredAssetMetadata = {
  size?: number
  updatedAt?: string | Date
  metadata?: Record<string, unknown>
}

const requestUrlStorage = new AsyncLocalStorage<string>()

export function assetRequestContext(): MiddlewareHandler {
  return async (c: Context, next: () => Promise<void>) => {
    await requestUrlStorage.run(c.req.url, next)
  }
}

export function runWithAssetRequestUrl<T>(url: string, callback: () => T | Promise<T>) {
  return requestUrlStorage.run(url, callback)
}

function currentRequestUrl() {
  const url = requestUrlStorage.getStore()
  if (!url) throw new Error('Stored asset projection requires an active request URL.')
  return url
}

export function storedAsset(key: string, metadata: StoredAssetMetadata = {}): StoredAsset {
  const id = uploadKey.parse(key)
  const name = id.split('/').pop() || id
  const extension = name.split('.').pop()?.toLowerCase()
  const mimeType = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    gif: 'image/gif',
    webp: 'image/webp',
    svg: 'image/svg+xml',
    pdf: 'application/pdf',
    txt: 'text/plain',
  }[extension ?? '']
  const url = new URL('/files/object', currentRequestUrl())
  url.searchParams.set('key', id)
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

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object') return false
  const prototype = Object.getPrototypeOf(value)
  return prototype === Object.prototype || prototype === null
}

export function projectStoredAssets(value: unknown): unknown {
  if (typeof value === 'string') return uploadKeyPattern.test(value.trim()) ? storedAsset(value) : value
  if (Array.isArray(value)) {
    let projected: unknown[] | undefined
    for (let index = 0; index < value.length; index++) {
      const next = projectStoredAssets(value[index])
      if (Object.is(next, value[index])) continue
      projected ??= value.slice()
      projected[index] = next
    }
    return projected ?? value
  }
  if (isPlainObject(value)) {
    if (value.kind === 'file' && typeof value.id === 'string' && typeof value.url === 'string') return value
    let projected: Record<string, unknown> | undefined
    for (const key in value) {
      if (!Object.hasOwn(value, key)) continue
      const next = projectStoredAssets(value[key])
      if (Object.is(next, value[key])) continue
      projected ??= { ...value }
      projected[key] = next
    }
    return projected ?? value
  }
  return value
}

export function publicRecord<TSchema extends z.ZodType>(schema: TSchema, value: unknown): z.output<TSchema> {
  return schema.parse(projectStoredAssets(value))
}

export function publicRecords<TSchema extends z.ZodType>(schema: TSchema, values: unknown[]): z.output<TSchema>[] {
  return values.map((value) => publicRecord(schema, value))
}

export function storedAssetModel<TSchema extends z.ZodType>(schema: TSchema) {
  return {
    schema,
    run: (record: unknown) => publicRecord(schema, record),
  }
}
