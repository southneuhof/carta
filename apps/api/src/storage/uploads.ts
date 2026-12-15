import { randomUUID } from 'node:crypto'
import type { Context } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { HttpError, notFound, validationError } from '@southneuhof/sprindle'
import type { z } from 'zod/v4'
import { deleteObject, getObjectBytes, putObject } from './s3'

export type UploadFormat = 'png' | 'jpg' | 'webp' | 'pdf'
export type ValidatedUpload = { field: string; extension: UploadFormat; contentType: string; bytes: Buffer; size: number }
export type MultipartFileRule = { allow: readonly UploadFormat[]; maxCount?: number; maxBytes?: number; required?: boolean; message?: string }
export type ReadMultipartOptions<TSchema extends z.ZodType, TFiles extends Record<string, MultipartFileRule>> = { schema: TSchema; files: TFiles; dataField?: string; maxTotalBytes?: number }
export type MultipartResult<TSchema extends z.ZodType, TFiles extends Record<string, MultipartFileRule>> = { data: z.output<TSchema>; files: { [K in keyof TFiles]: ValidatedUpload[] } }

const DEFAULT_MAX_FILE_BYTES = 5 * 1024 * 1024
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
const JPG_MAGIC = Buffer.from([0xff, 0xd8, 0xff])
const CONTENT_TYPES: Record<UploadFormat, string> = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', pdf: 'application/pdf' }

function detectUploadFormat(b: Buffer): UploadFormat | undefined {
  if (b.length >= 8 && b.subarray(0, 8).equals(PNG_MAGIC)) return 'png'
  if (b.length >= 3 && b.subarray(0, 3).equals(JPG_MAGIC)) return 'jpg'
  if (b.length >= 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') return 'webp'
  if (b.length >= 5 && b.toString('ascii', 0, 5) === '%PDF-') return 'pdf'
}

export async function readMultipart<TSchema extends z.ZodType, TFiles extends Record<string, MultipartFileRule>>(
  c: Context,
  options: ReadMultipartOptions<TSchema, TFiles>,
): Promise<MultipartResult<TSchema, TFiles>> {
  const maxSize = options.maxTotalBytes ?? Object.values(options.files).reduce((t, r) => t + (r.maxCount ?? 1) * (r.maxBytes ?? DEFAULT_MAX_FILE_BYTES), 256 * 1024)
  await bodyLimit({ maxSize, onError: () => { throw new HttpError(413, 'payload_too_large', { message: 'The upload is too large.' }) } })(c, async () => {})
  let form: FormData
  try { form = await c.req.formData() } catch { throw validationError('Send the payload and files as multipart form data.') }

  const dataField = options.dataField ?? 'data'
  let rawData: unknown
  try {
    const raw = form.get(dataField)
    if (typeof raw !== 'string') throw new Error()
    rawData = JSON.parse(raw)
  } catch { throw validationError([{ path: [dataField], message: 'The form data is missing or invalid.' }]) }

  const data = options.schema.parse(rawData)
  const files = {} as { [K in keyof TFiles]: ValidatedUpload[] }
  for (const [field, rule] of Object.entries(options.files) as Array<[keyof TFiles & string, MultipartFileRule]>) {
    const entries = form.getAll(field)
    const maxCount = rule.maxCount ?? 1
    const maxBytes = rule.maxBytes ?? DEFAULT_MAX_FILE_BYTES
    const fail = (fallback: string): never => { throw validationError([{ path: [field], message: rule.message ?? fallback }]) }
    if (rule.required && !entries.length) fail(`Attach a file for ${field}.`)
    if (entries.length > maxCount) fail(`Attach at most ${maxCount} file${maxCount === 1 ? '' : 's'}.`)
    const uploads: ValidatedUpload[] = []
    for (const entry of entries) {
      if (typeof entry !== 'object' || !entry || !('arrayBuffer' in entry) || typeof entry.arrayBuffer !== 'function' || entry.size <= 0 || entry.size > maxBytes) {
        fail(`Each file must be ${Math.round(maxBytes / (1024 * 1024))} MB or smaller.`)
      }
      const bytes = Buffer.from(await (entry as File).arrayBuffer())
      const format = detectUploadFormat(bytes)
      if (!format || !rule.allow.includes(format)) throw validationError([{ path: [field], message: rule.message ?? `Unsupported file type. Allowed: ${rule.allow.join(', ')}.` }])
      uploads.push({ field, extension: format, contentType: CONTENT_TYPES[format], bytes, size: bytes.length })
    }
    files[field] = uploads
  }
  return { data, files }
}

export async function withUploadedObjects<TFiles extends Record<string, readonly ValidatedUpload[]>, TResult>(
  files: TFiles,
  options: { prefix: string; save: (keys: { [K in keyof TFiles]: string[] }) => Promise<TResult> },
): Promise<TResult> {
  const prefix = options.prefix.replace(/^\/+|\/+$/g, '')
  if (!prefix) throw new Error('Upload prefix is required.')
  const uploaded: string[] = []
  const keysByField = {} as { [K in keyof TFiles]: string[] }
  try {
    for (const [field, entries] of Object.entries(files) as Array<[keyof TFiles & string, readonly ValidatedUpload[]]>) {
      const fieldKeys: string[] = []
      for (const file of entries) {
        const key = `${prefix}/${randomUUID()}.${file.extension}`
        await putObject(key, file.bytes, file.contentType)
        uploaded.push(key)
        fieldKeys.push(key)
      }
      keysByField[field] = fieldKeys
    }
    return await options.save(keysByField)
  } catch (error) {
    if (uploaded.length) await Promise.allSettled(uploaded.map(deleteObject))
    throw error
  }
}

export async function streamStoredObject(key: string | undefined, options: { visibility: 'public' | 'private'; cacheControl?: string }): Promise<Response> {
  const extension = key?.split('.').pop()?.toLowerCase() as UploadFormat | undefined
  if (!key || !extension || !(extension in CONTENT_TYPES)) throw notFound()
  let bytes: Uint8Array
  try { bytes = await getObjectBytes(key) } catch (error) {
    const err = error as { name?: string; Code?: string; $metadata?: { httpStatusCode?: number } } | null
    if (err?.name === 'NoSuchKey' || err?.Code === 'NoSuchKey' || err?.$metadata?.httpStatusCode === 404) throw notFound()
    throw error
  }
  return new Response(Buffer.from(bytes), {
    headers: {
      'Content-Type': CONTENT_TYPES[extension],
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': options.cacheControl ?? (options.visibility === 'public' ? 'public, max-age=3600' : 'private, no-store'),
    },
  })
}
