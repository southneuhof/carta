import type { Context, Hono, MiddlewareHandler } from 'hono'
import type { ContentfulStatusCode } from 'hono/utils/http-status'
import { z } from 'zod'
import { HttpError, isHttpError, isZodError, notFound, toErrorEnvelope, validationError, zodErrorIssues, type ErrorIssue } from './errors.js'
import {
  BODYLESS_STATUSES, compileManifest, resolveListQuery, resolveResponse, resolveSelectSchema,
  type CompiledEndpoint, type CompiledResource, type FileRouteManifest,
} from './manifest.js'
import type {
  DataWriteHook, DetailState, Hooks, Issues, ListResult, ListState, ParsedListQuery, RequestArgs,
  ResourceAdapter, ResourceOperations, RuntimeArgs, RuntimePipeline, RuntimeRoute, RuntimeScope,
} from './routes.js'

export { compileManifest } from './manifest.js'
export type { FileRouteManifest, FileRouteManifestEntry } from './manifest.js'

const LOGGER_KEY = 'logger', REQUEST_ID_KEY = 'requestId'

export interface Logger {
  info: (object: object, message?: string) => void
  warn: (object: object, message?: string) => void
  error: (object: object, message?: string) => void
}
export const consoleLogger: Logger = {
  info: (object, message) => console.info(message ?? '', object),
  warn: (object, message) => console.warn(message ?? '', object),
  error: (object, message) => console.error(message ?? '', object),
}
export interface SprindleInstallOptions {
  context?: Record<string, unknown>; identity?: (c: Context) => unknown; logger?: Logger
  pipeline?: RuntimePipeline; dataWrite?: DataWriteHook; adapter?: ResourceAdapter
}

export function installSprindle<TApp extends Hono<any, any>>(app: TApp, manifest: FileRouteManifest, options: SprindleInstallOptions = {}): TApp {
  const groups = compileManifest(manifest)
  const operations = new Map<object, ResourceOperations>()
  for (const { methods } of groups) {
    for (const { route, resource, sourcePath } of methods.values()) {
      if (route.kind === 'route' || !resource || operations.has(resource.adapterScope)) continue
      const resolved = resource.source ?? options.adapter?.(resource.entity, resource.read)
      if (resolved) operations.set(resource.adapterScope, resolved)
      else if (!route.config.run) throw new Error(`${sourcePath}: "${resource.entity.name}" needs a resource source or adapter.`)
    }
  }
  if (options.logger) app.use('*', async (c, next) => { c.set(LOGGER_KEY, options.logger); await next() })
  for (const { httpPath, methods, parameters } of groups) {
    const ordered = [...methods.entries()].sort(([a], [b]) => Number(b === 'HEAD') - Number(a === 'HEAD'))
    for (const [method, endpoint] of ordered) {
      const handlers = [...(endpoint.route.config.middleware ?? []), requestHandler(endpoint, parameters, options, operations)]
      if (method === 'HEAD') {
        app.on(['GET'], [httpPath], ...handlers.map((h): MiddlewareHandler => (c, next) => c.req.method === 'HEAD' ? h(c, next) : next()))
      } else {
        app.on([method], [httpPath], ...handlers)
      }
    }
  }
  for (const { httpPath, methods } of groups) {
    const allowed = new Set([...methods.keys(), ...(methods.has('GET') ? ['HEAD'] : []), 'OPTIONS'])
    const allow = [...allowed].sort().join(', ')
    if (!methods.has('OPTIONS')) app.on('OPTIONS', httpPath, (c) => c.body(null, 204, { Allow: allow }))
    app.all(httpPath, (c) => c.json({ error: 'method_not_allowed' }, 405, { Allow: allow }))
  }
  return app
}

type BaseArgs = RequestArgs<RuntimeScope>
const asArray = <T>(value: Hooks<T> | undefined): readonly T[] => value === undefined ? [] : Array.isArray(value) ? value : [value as T]
const normalizeIssues = (issues: Issues): ErrorIssue[] => [issues].flat().map((i) => typeof i === 'string' ? { path: [], message: i } : i)
const memoizeIdentity = (resolve: () => unknown) => { let id: Promise<unknown> | undefined; return () => (id ??= Promise.resolve().then(resolve)) }

async function runAuthorize(pipeline: RuntimePipeline, args: BaseArgs) {
  for (const hook of asArray(pipeline.authorize)) {
    const result = await hook(args)
    if (result instanceof Response) return result
    if (result) throw new HttpError(403, 'forbidden', { issues: normalizeIssues(result) })
  }
}

async function parseInput<T>(schema: z.ZodType<T>, value: unknown): Promise<T> {
  const result = await schema.safeParseAsync(value)
  if (!result.success) throw validationError(zodErrorIssues(result.error))
  return result.data
}

const jsonBody = (c: Context) => c.req.json().catch((error: unknown) => {
  if (error instanceof SyntaxError) throw validationError('Invalid JSON body.')
  throw error
})

function requestHandler(endpoint: CompiledEndpoint, parameters: string[], options: SprindleInstallOptions, operations: Map<object, ResourceOperations>) {
  const { route, resource } = endpoint
  const source = resource && operations.get(resource.adapterScope)
  const listQuery = route.kind === 'list' ? resolveListQuery(route.config.query, resource?.read?.query, resource?.read?.defaultSort?.order) : undefined
  const listFields = new Set(listQuery?.schemas.flatMap((s) => s instanceof z.ZodObject ? Object.keys(s.shape) : []))
  const { status } = resolveResponse(route)

  return async (c: Context) => {
    const params: BaseArgs['params'] = Object.create(null)
    const entered: { pipeline: RuntimePipeline; args: BaseArgs }[] = []
    let args: BaseArgs = { c, params, context: { ...options.context }, identity: memoizeIdentity(() => options.identity?.(c)) }
    let enrichment: BaseArgs | undefined
    let state: object | undefined
    const parsed: Pick<RuntimeArgs, 'input' | 'query'> = {}

    try {
      if (options.pipeline) entered.push({ pipeline: options.pipeline, args })
      for (const parameter of parameters) {
        const value = c.req.param(parameter)
        if (!value) throw validationError([{ path: [parameter], message: 'Required path parameter.' }])
        params[parameter] = value
      }
      if (options.pipeline) { const denied = await runAuthorize(options.pipeline, args); if (denied) return denied }
      for (const [scopeIndex, scope] of endpoint.scopes.entries()) {
        const parent = args
        const resolve = scope.identity
        args = { ...parent, identity: resolve ? memoizeIdentity(() => resolve(parent)) : parent.identity }
        entered.push({ pipeline: scope, args })
        args.context = { ...parent.context, ...await scope.context?.(args) }
        if (resource?.enrichScopeIndex === scopeIndex) enrichment = args
        const denied = await runAuthorize(scope, args)
        if (denied) return denied
      }
      entered.push({ pipeline: route.config, args })
      const denied = await runAuthorize(route.config, args)
      if (denied) return denied

      if (route.kind === 'route') {
        const { config } = route
        if (config.params) Object.assign(params, await parseInput(config.params, params))
        if (config.input) parsed.input = await parseInput(config.input, await jsonBody(c))
        if (config.query instanceof z.ZodType) parsed.query = await parseInput(config.query, c.req.query())
        state = await config.state?.({ ...args, ...parsed }) ?? {}
      } else if (listQuery) {
        const requested = c.req.query()
        const raw: Record<string, string> = { ...(requested.sort === undefined ? listQuery.defaults : { sort: listQuery.defaults?.sort }), ...requested }
        const [first, ...rest] = listQuery.schemas
        const inputFor = (s: z.ZodType) => s instanceof z.ZodObject && s.def.catchall instanceof z.ZodNever
          ? Object.fromEntries(Object.entries(raw).filter(([k]) => !listFields.has(k) || Object.hasOwn(s.shape, k))) : raw
        let query = await parseInput(first, inputFor(first)) as ParsedListQuery
        for (const schema of rest) {
          const additions = await parseInput(schema, inputFor(schema)) as Record<string, unknown>
          const fields = Object.entries(additions).filter(([k, v]) => !Object.hasOwn(query, k) || v !== raw[k] || (schema instanceof z.ZodObject && Object.hasOwn(schema.shape, k)))
          query = { ...query, ...Object.fromEntries(fields) }
        }
        state = { query, where: [] } satisfies ListState
      } else if (route.kind === 'create' || route.kind === 'update') {
        const { entity } = resource!
        const input = await parseInput(entity.schemas[route.kind]!, await jsonBody(c))
        const values = await options.dataWrite?.({ c, entity, context: args.context, identity: args.identity, operation: route.kind }) ?? {}
        state = route.kind === 'create' ? { input, values } : { id: params[endpoint.param!], input, values, where: [] }
      } else {
        state = { id: params[endpoint.param!], where: [] }
      }

      const ready = state
      const layerArgs = (base: BaseArgs): RuntimeArgs => ({ ...base, ...parsed, state: ready })
      for (const { pipeline, args: base } of entered) {
        for (const hook of asArray(pipeline.before)) {
          const patch = await hook(layerArgs(base))
          if (!patch) continue
          const next = { ...patch }
          if (route.kind !== 'route' && 'where' in ready && Array.isArray(ready.where) && 'where' in next) {
            next.where = next.where == null ? ready.where : [...ready.where, ...[next.where].flat()]
          }
          if (route.kind !== 'route' && 'values' in ready && 'values' in next) next.values = Object.assign({}, ready.values, next.values)
          Object.assign(ready, next)
        }
      }
      for (const { pipeline, args: base } of entered) {
        for (const hook of asArray(pipeline.validate)) {
          const issues = await hook(layerArgs(base))
          if (issues) throw validationError(normalizeIssues(issues))
        }
      }

      const complete = layerArgs(args)
      let response = route.kind === 'route'
        ? toResponse(c, await route.config.action!(complete), status)
        : await runResource(route, complete, source, resource!, enrichment ?? args, status)
      for (const { pipeline, args: base } of [...entered].reverse()) {
        for (const hook of asArray(pipeline.after)) response = await hook({ ...layerArgs(base), response }) ?? response
      }
      return response
    } catch (cause) {
      let error = cause
      for (let i = entered.length - 1; i >= 0; i--) {
        const { pipeline, args: base } = entered[i]
        try {
          for (const hook of asArray(pipeline.error)) {
            const response = await hook({ ...base, ...parsed, state, error })
            if (response) return response
          }
        } catch (hookError) { error = hookError }
      }
      if (isHttpError(error)) return c.json(toErrorEnvelope(error), error.status as ContentfulStatusCode)
      throw error instanceof Error ? error : new Error('Sprindle request failed.', { cause: error })
    }
  }
}

const toResponse = (c: Context, value: unknown, status: number) =>
  value instanceof Response ? value : BODYLESS_STATUSES.has(status) ? c.body(null, status as 204 | 205 | 304) : c.json(value as object, status as ContentfulStatusCode)

async function runResource(
  route: RuntimeRoute, args: RuntimeArgs, source: ResourceOperations | undefined,
  resource: CompiledResource, enrichment: BaseArgs, status: number,
) {
  const { c, state } = args
  const { entity, enrich } = resource
  const { run, enrich: enrichRoute } = route.config
  const select = resolveSelectSchema(resource)!

  const project = async (record: unknown) => {
    if (!enrich) return record
    try { return await enrich.run(record, enrichment) } catch (error) {
      if (isZodError(error)) throw new Error(`Enrichment for "${entity.name}" failed schema validation.`, { cause: error })
      throw error
    }
  }
  const parseRecord = async (record: unknown) => {
    const result = await select.safeParseAsync(record)
    if (!result.success) throw new Error(`Select schema for "${entity.name}" rejected record.`, { cause: result.error })
    return result.data
  }

  if (route.kind === 'list') {
    const listState = state as ListState
    const result = (run ? await run(args) : await source!.list(listState)) as ListResult
    const records = await Promise.all(result.data.map(project))
    const enriched = (await enrichRoute?.(records, args) ?? records) as unknown[]
    const data = await Promise.all(enriched.map(parseRecord))
    const { page, pageSize } = listState.query
    return toResponse(c, { data, meta: { page, pageSize, total: result.total }, ...(result.context ? { context: result.context } : {}) }, status)
  }
  if (route.kind === 'delete') {
    if ((run ? await run(args) : await source!.delete(state as DetailState)) === false) throw notFound()
    return toResponse(c, { ok: true }, status)
  }
  const record = run ? await run(args) : await (source![route.kind as 'create' | 'update' | 'detail'] as (arg: object) => Promise<unknown>)(state)
  if (record == null && route.kind !== 'create') throw notFound()
  const projected = await project(record)
  return toResponse(c, { data: await parseRecord(await enrichRoute?.(projected, args) ?? projected) }, status)
}

export const requestContext = (): MiddlewareHandler => async (c, next) => {
  const requestId = c.req.header('x-request-id') || crypto.randomUUID()
  c.set(REQUEST_ID_KEY, requestId)
  c.header('x-request-id', requestId)
  await next()
}

export function sprindleOnError(error: Error, c: Context) {
  if (isHttpError(error)) return c.json(toErrorEnvelope(error), error.status as ContentfulStatusCode)
  const logger: Logger = c.get(LOGGER_KEY) ?? consoleLogger
  logger.error({ requestId: c.get(REQUEST_ID_KEY), method: c.req.method, path: c.req.path, error }, 'Sprindle request failed.')
  return c.json({ error: 'internal_error' }, 500)
}

export const sprindleNotFound = (c: Context) => c.json({ error: 'not_found' }, 404)
