import { subtle } from 'node:crypto'

const PRESIGNED_URL_EXPIRES_IN = 900
const ALGORITHM = 'AWS4-HMAC-SHA256'
const SCOPE = 'us-east-1/s3/aws4_request'
const encoder = new TextEncoder()
const hmac = { name: 'HMAC', hash: 'SHA-256' }
const xmlEntities: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }

interface Storage {
  endpoint: URL
  bucket: string
  accessKey: string
  secretKey: string
  signingKey?: { date: string; key: ReturnType<typeof deriveSigningKey> }
}

interface ListObjectsResult {
  Contents?: { Key?: string; LastModified?: Date; Size?: number }[]
  CommonPrefixes?: { Prefix?: string }[]
  NextContinuationToken?: string
  IsTruncated?: boolean
}

let storage: Storage | undefined
const requiredEnv = (name: 'S3_ENDPOINT' | 'S3_BUCKET' | 'S3_ACCESS_KEY' | 'S3_SECRET_KEY') => {
  const value = process.env[name]?.trim()
  if (!value) throw new Error(`${name} is required.`)
  return value
}
function getStorage(): Storage {
  if (storage) return storage
  const endpoint = new URL(requiredEnv('S3_ENDPOINT'))
  if (!['http:', 'https:'].includes(endpoint.protocol)) throw new Error('S3_ENDPOINT must use http or https.')
  return (storage = { endpoint, bucket: requiredEnv('S3_BUCKET'), accessKey: requiredEnv('S3_ACCESS_KEY'), secretKey: requiredEnv('S3_SECRET_KEY') })
}

const encode = (value: string) => encodeURIComponent(value).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)
const sha256 = async (value: BufferSource) => Buffer.from(await subtle.digest('SHA-256', value)).toString('hex')
const importKey = (key: BufferSource) => subtle.importKey('raw', key, hmac, false, ['sign'])

async function deriveSigningKey(secret: string, date: string) {
  let key = await importKey(encoder.encode(`AWS4${secret}`))
  for (const part of [date, ...SCOPE.split('/')]) key = await importKey(await subtle.sign('HMAC', key, encoder.encode(part)))
  return key
}

async function signRequest(
  method: 'GET' | 'PUT' | 'DELETE' | 'HEAD',
  { key, query = {}, contentType, body, presign = false }: { key?: string; query?: Record<string, string>; contentType?: string; body?: Uint8Array<ArrayBuffer>; presign?: boolean },
  config = getStorage(),
) {
  const { endpoint, bucket, accessKey, secretKey } = config
  const segments = key?.split('/') ?? []
  if (segments.some((s) => s === '.' || s === '..')) throw new Error('S3 object key contains a relative path segment.')
  const basePath = endpoint.pathname.replace(/\/$/, '').split('/').map((p) => encode(decodeURIComponent(p))).join('/')
  const path = `${basePath}/${[bucket, ...segments].map(encode).join('/')}`
  const timestamp = new Date().toISOString().replace(/[:-]|\.\d{3}/g, '')
  const date = timestamp.slice(0, 8)
  const scope = `${date}/${SCOPE}`
  const credential = `${accessKey}/${scope}`
  const payloadHash = presign ? 'UNSIGNED-PAYLOAD' : await sha256(body ?? encoder.encode(''))
  const headers = new Headers({ host: endpoint.host })
  if (contentType !== undefined) headers.set('content-type', contentType)
  if (!presign) { headers.set('x-amz-content-sha256', payloadHash); headers.set('x-amz-date', timestamp) }
  const headerNames = [...headers.keys()].join(';')
  const canonicalHeaders = [...headers].map(([n, v]) => `${n}:${v.replace(/\s+/g, ' ')}\n`).join('')
  const params = new URLSearchParams(endpoint.searchParams)
  for (const [n, v] of Object.entries(query)) params.set(n, v)
  if (presign) {
    for (const [n, v] of Object.entries({ 'X-Amz-Algorithm': ALGORITHM, 'X-Amz-Credential': credential, 'X-Amz-Date': timestamp, 'X-Amz-Expires': String(PRESIGNED_URL_EXPIRES_IN), 'X-Amz-SignedHeaders': headerNames })) params.set(n, v)
  }
  const search = [...params.entries()].map(([k, v]) => [encode(k), encode(v)] as const)
    .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0))
    .map(([k, v]) => `${k}=${v}`).join('&')
  const canonicalRequest = [method, path, search, canonicalHeaders, headerNames, payloadHash].join('\n')
  const stringToSign = [ALGORITHM, timestamp, scope, await sha256(encoder.encode(canonicalRequest))].join('\n')
  if (config.signingKey?.date !== date) config.signingKey = { date, key: deriveSigningKey(secretKey, date) }
  const signature = Buffer.from(await subtle.sign('HMAC', await config.signingKey.key, encoder.encode(stringToSign))).toString('hex')
  const url = endpoint.origin + path
  if (presign) return { url: `${url}?${search}&X-Amz-Signature=${signature}`, headers }
  headers.set('authorization', `${ALGORITHM} Credential=${credential}, SignedHeaders=${headerNames}, Signature=${signature}`)
  return { url: search ? `${url}?${search}` : url, headers }
}

async function request(method: Parameters<typeof signRequest>[0], options: Parameters<typeof signRequest>[1], config?: Storage, signal = AbortSignal.timeout(15_000)) {
  const { url, headers } = await signRequest(method, options, config)
  const response = await fetch(url, { method, headers, body: options.body, redirect: 'error', signal })
  if (!response.ok) {
    await response.body?.cancel()
    throw Object.assign(new Error(`S3 ${method} failed with HTTP ${response.status}.`), { $metadata: { httpStatusCode: response.status } })
  }
  return response
}

export const headBucket = async (config: Storage, signal: AbortSignal): Promise<void> => { await request('HEAD', {}, config, signal) }

function xmlField(xml: string, name: string) {
  if (new RegExp(`<${name}\\s*/>`).test(xml)) return ''
  return new RegExp(`<${name}>([^<]*)</${name}>`).exec(xml)?.[1]?.replace(
    /&(amp|lt|gt|quot|apos|#x[\da-fA-F]+|#\d+);/g,
    (_, e: string) => xmlEntities[e] ?? String.fromCodePoint(e.startsWith('#x') ? Number.parseInt(e.slice(2), 16) : Number(e.slice(1))),
  )
}

function parseListObjects(xml: string): ListObjectsResult {
  const result = /^\s*(?:<\?xml[^?]*\?>\s*)?<ListBucketResult(?:\s[^>]*)?>([\s\S]*)<\/ListBucketResult>\s*$/.exec(xml)?.[1]
  if (result === undefined) throw new Error('Invalid S3 ListObjectsV2 response.')
  const contents = [...result.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)].map(([, item = '']) => {
    const modified = xmlField(item, 'LastModified')
    const lastModified = modified === undefined ? undefined : new Date(modified)
    if (lastModified && !Number.isFinite(lastModified.getTime())) throw new Error('Invalid S3 LastModified.')
    const sizeText = xmlField(item, 'Size')
    const size = sizeText === undefined ? undefined : Number(sizeText)
    if (sizeText !== undefined && (!/^\d+$/.test(sizeText) || !Number.isSafeInteger(size))) throw new Error('Invalid S3 Size.')
    return { Key: xmlField(item, 'Key'), LastModified: lastModified, Size: size }
  })
  const commonPrefixes = [...result.matchAll(/<CommonPrefixes>([\s\S]*?)<\/CommonPrefixes>/g)].map(([, item = '']) => ({ Prefix: xmlField(item, 'Prefix') }))
  const fields = result.replace(/<(Contents|CommonPrefixes)>[\s\S]*?<\/\1>/g, '')
  const truncated = xmlField(fields, 'IsTruncated')
  return {
    Contents: contents.length ? contents : undefined,
    CommonPrefixes: commonPrefixes.length ? commonPrefixes : undefined,
    NextContinuationToken: xmlField(fields, 'NextContinuationToken'),
    IsTruncated: truncated === undefined ? undefined : truncated === 'true',
  }
}

export const createPresignedUpload = async ({ key, contentType }: { key: string; contentType: string }) =>
  ({ url: (await signRequest('PUT', { key, contentType, presign: true })).url, expiresIn: PRESIGNED_URL_EXPIRES_IN })

export const createPresignedDownload = async (key: string) =>
  ({ url: (await signRequest('GET', { key, presign: true })).url, expiresIn: PRESIGNED_URL_EXPIRES_IN })

export async function putObject(key: string, body: Uint8Array, contentType: string): Promise<void> {
  const bytes = body.buffer instanceof ArrayBuffer ? new Uint8Array(body.buffer, body.byteOffset, body.byteLength) : Uint8Array.from(body)
  await (await request('PUT', { key, body: bytes, contentType })).body?.cancel()
}

export async function getObjectBytes(key: string): Promise<Uint8Array> {
  const response = await request('GET', { key })
  if (!response.body) throw new Error('Stored object has no body.')
  return new Uint8Array(await response.arrayBuffer())
}

export async function listObjects(prefix: string, continuationToken?: string): Promise<ListObjectsResult> {
  const query = { 'list-type': '2', prefix, delimiter: '/', ...(continuationToken ? { 'continuation-token': continuationToken } : {}) }
  return parseListObjects(await (await request('GET', { query })).text())
}

export const deleteObject = async (key: string) => { await (await request('DELETE', { key })).body?.cancel() }
