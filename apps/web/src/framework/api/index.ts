import createClient, { type ClientPathsWithMethod, type MethodResponse, type ParamsOption } from 'openapi-fetch'
import type { CollectionLoadContext, CollectionResult, RecordLoadContext, SchemaIssue } from '@southneuhof/loom'
import { z } from 'zod/v4'
import { operationBodySchemas, operationPermissions, operationRecordSchemas } from '../../api/meta'
import type { paths } from '../../api/schema'
import { normalizeCollection, normalizeError, normalizeRecord, unwrapData, type CartaSubmitError } from '../adapters/data/normalize'

const configuredUrl = import.meta.env?.VITE_API_URL ?? ''
const baseUrl = globalThis.location ? new URL(configuredUrl || '/', globalThis.location.origin).href : configuredUrl
const client = createClient<paths, 'application/json'>({ baseUrl, credentials: 'include', fetch: (request) => globalThis.fetch(request) })

type Method = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'
type WriteMethod = Exclude<Method, 'GET'>
type Path<M extends Method> = ClientPathsWithMethod<typeof client, Lowercase<M>>
type Operation<M extends Method, P extends Path<M>> = paths[P][Lowercase<M> & keyof paths[P]]
type JsonBody<T> = T extends { requestBody?: infer B } ? (NonNullable<B> extends { content: infer Content } ? Content['application/json' & keyof Content] : never) : never
type RequestOptions<M extends Method, P extends Path<M>> = ParamsOption<Operation<M, P>> &
  (Operation<M, P> extends { requestBody: unknown } ? { body: JsonBody<Operation<M, P>> } : { body?: JsonBody<Operation<M, P>> }) & { signal?: AbortSignal }
type RequestArguments<M extends Method, P extends Path<M>> = {} extends RequestOptions<M, P> ? [request?: RequestOptions<M, P>] : [request: RequestOptions<M, P>]
type Data<T> = T extends { data: infer Value } ? Value : T
type Row<T> = T extends (infer Item)[] ? Item : T
type Result<M extends Method, P extends Path<M>> = Data<MethodResponse<typeof client, Lowercase<M>, P>>
type CollectionPath = {
  [P in Path<'GET'>]: Result<'GET', P> extends readonly object[] ? ([Result<'GET', P>] extends [never] ? never : P) : never
}[Path<'GET'>]
type CollectionRow<P extends CollectionPath> = Extract<Row<Result<'GET', P>>, object>
type GetParameter<P extends Path<'GET'>, K extends string> = K extends keyof NonNullable<RequestOptions<'GET', P>['params']> ? NonNullable<RequestOptions<'GET', P>['params']>[K] : never
type BodyKey = keyof typeof operationBodySchemas
type RecordKey = keyof typeof operationRecordSchemas
type PermissionKey = keyof typeof operationPermissions
type PermissionMethod = PermissionKey extends `${infer M} ${string}` ? M : never
type ObjectSchema<T> = z.ZodObject<{ [K in keyof T]-?: z.ZodType<T[K], T[K]> }>

export type ApiBody<M extends WriteMethod, P extends Path<M>> = NonNullable<RequestOptions<M, P>['body']>

export class ApiError extends Error implements CartaSubmitError {
  declare code?: string
  declare details?: Record<string, unknown>
  declare issues?: SchemaIssue[]
  declare operation?: string
  declare postWrite?: boolean
  declare retryable?: boolean
  declare writeOutcome?: 'uncertain'

  constructor(
    readonly status: number | undefined,
    error: unknown,
    uncertainOperation?: string
  ) {
    const normalized = normalizeError(error)
    super(normalized.message, { cause: error })
    this.name = 'ApiError'
    Object.assign(this, normalized)
    if (uncertainOperation) {
      Object.assign(this, {
        code: 'CARTA_WRITE_OUTCOME_UNCERTAIN',
        operation: uncertainOperation,
        postWrite: true,
        retryable: false,
        writeOutcome: 'uncertain' as const,
      })
    }
  }
}

const request = client.request as (method: Lowercase<Method>, path: string, options: object) => Promise<{ response: Response; error?: unknown }>

async function responsePayload(method: Method, path: string, options: object = {}): Promise<unknown> {
  let status: number | undefined
  try {
    const result = await request(method.toLowerCase() as Lowercase<Method>, path, { ...options, parseAs: 'stream' })
    status = result.response.status
    if (result.response.ok) return status === 204 ? undefined : await result.response.json()
    throw new ApiError(status, result.error || new Error(`Request failed (HTTP ${status}).`))
  } catch (error) {
    if (method !== 'GET' && (status === undefined || status < 400 || status === 408 || status >= 500)) {
      throw new ApiError(status, error, `${method} ${path}`)
    }
    throw error
  }
}

async function call<M extends Method, P extends Path<M>>(method: M, path: P, ...[options]: RequestArguments<M, P>): Promise<Result<M, P>> {
  return unwrapData(await responsePayload(method, path, options)) as Result<M, P>
}

async function download<P extends Path<'GET'>>(path: P, ...[options]: RequestArguments<'GET', P>): Promise<Blob> {
  const { response, error } = await request('get', path, { ...options, parseAs: 'stream' })
  if (!response.ok) throw new ApiError(response.status, error || new Error(`Request failed (HTTP ${response.status}).`))
  return response.blob()
}

function mutate<M extends WriteMethod, P extends Path<M>>(method: M, path: P) {
  return (...options: RequestArguments<M, P>) => call(method, path, ...options)
}

export function permission<M extends PermissionMethod, P extends string>(
  method: M,
  path: P & (`${M} ${P}` extends PermissionKey ? P : never)
): (typeof operationPermissions)[`${M} ${P}` & PermissionKey] {
  return operationPermissions[`${method} ${path}` as `${M} ${P}` & PermissionKey]
}

const schemaCache = new Map<string, z.ZodType>()

function cachedSchema(key: string, schema: unknown) {
  let converted = schemaCache.get(key)
  if (!converted) {
    const runtime = z.fromJSONSchema(schema as Parameters<typeof z.fromJSONSchema>[0])
    converted = key.startsWith('body ') && runtime instanceof z.ZodObject ? runtime.strip() : runtime
    schemaCache.set(key, converted)
  }
  return converted
}

function bodySchema<M extends WriteMethod, P extends Path<M>>(method: M, path: P & (`${M} ${P}` extends BodyKey ? P : never)): ObjectSchema<ApiBody<M, P>> {
  return cachedSchema(`body ${method} ${path}`, operationBodySchemas[`${method} ${path}` as BodyKey]) as ObjectSchema<ApiBody<M, P>>
}

function recordSchema<P extends Path<'GET'>>(path: P & (`GET ${P}` extends RecordKey ? P : never)): ObjectSchema<Row<Result<'GET', P>>>
function recordSchema<M extends Method, P extends Path<M>>(path: P & (`${M} ${P}` extends RecordKey ? P : never), method: M): ObjectSchema<Row<Result<M, P>>>
function recordSchema(path: string, method: Method = 'GET') {
  return cachedSchema(`record ${method} ${path}`, operationRecordSchemas[`${method} ${path}` as RecordKey])
}

export const collectionQueryFields = {
  page: z.coerce.number().int().positive().optional(),
  pageSize: z.coerce.number().int().positive().optional(),
  search: z.string().optional(),
  sort: z.string().optional(),
  order: z.enum(['asc', 'desc']).optional(),
}

interface LoadOptions<P extends Path<'GET'>> {
  params?: GetParameter<P, 'path'>
  query?: GetParameter<P, 'query'>
  signal?: AbortSignal
}

function splitParameters(path: string, source: Record<string, unknown>) {
  const query = { ...source }
  const params: Record<string, unknown> = {}
  for (const [, name] of path.matchAll(/\{([^}]+)\}/g)) {
    params[name] = query[name]
    delete query[name]
  }
  return { params, query, missing: Object.values(params).some((value) => value == null || value === '') }
}

function collection<P extends CollectionPath>(
  path: P,
  options: LoadOptions<P> & { querySchema?: z.ZodType<object> } = {}
): (context?: CollectionLoadContext<object>) => Promise<CollectionResult<CollectionRow<P>>> {
  return async (context) => {
    const { params, query, missing } = splitParameters(path, context?.searchParameters ?? {})
    if (options.params === undefined && missing) return { data: [] }
    const rawQuery = context?.query ?? {}
    const parsed = options.querySchema ? await options.querySchema.parseAsync(rawQuery) : rawQuery
    const payload = await responsePayload('GET', path, {
      params: { path: options.params ?? params, query: { ...query, ...parsed, ...options.query } },
      signal: context?.signal ?? options.signal,
    })
    const result = normalizeCollection<CollectionRow<P>>(payload)
    result.data = cachedSchema(`record GET ${path}`, operationRecordSchemas[`GET ${path}` as RecordKey])
      .array()
      .parse(result.data) as CollectionRow<P>[]
    return result
  }
}

function record<P extends Path<'GET'>>(path: P & (`GET ${P}` extends RecordKey ? P : never), options: LoadOptions<P> = {}) {
  return async (context?: Partial<RecordLoadContext>): Promise<Row<Result<'GET', P>> | undefined> => {
    const id = context?.id
    const identity = typeof id === 'object' ? id : id === undefined ? {} : { id }
    const { params, query, missing } = splitParameters(path, { ...context?.searchParameters, ...identity })
    if (options.params === undefined && missing) return undefined
    try {
      const payload = await responsePayload('GET', path, {
        params: { path: options.params ?? params, query: { ...query, ...options.query } },
        signal: context?.signal ?? options.signal,
      })
      return recordSchema<P>(path).parse(normalizeRecord(payload)) as Row<Result<'GET', P>>
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return undefined
      throw error
    }
  }
}

export const api = { collection, record, call, download, mutate, bodySchema, recordSchema, permission }
