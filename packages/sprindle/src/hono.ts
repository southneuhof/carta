import type { Context, Hono, MiddlewareHandler } from 'hono'
import type { ContentfulStatusCode } from 'hono/utils/http-status'
import { z } from 'zod'
import { HttpError, isHttpError, isZodError, notFound, toErrorEnvelope, validationError, zodErrorIssues, type ErrorIssue } from './errors.js'
import {
  BODYLESS_STATUSES, compileManifest, resolveListQuery, resolveResponse, resolveSelectSchema,
  type CompiledEndpoint, type CompiledResource, type FileRouteManifest,
} from './manifest.js'
import type {
  CreateState, DataWriteHook, DetailState, Hooks, Issues, ListState, RequestArgs, ResourceAdapter,
  ResourceOperations, RuntimeArgs, RuntimePipeline, RuntimeRoute, RuntimeScope, UpdateState,
} from './routes.js'

export { compileManifest } from './manifest.js'
export type { FileRouteManifest, FileRouteManifestEntry } from './manifest.js'

const LOGGER_KEY = 'logger'
const REQUEST_ID_KEY = 'requestId'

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
  context?: Record<string, unknown>
  identity?: (c: Context) => unknown
  logger?: Logger
  pipeline?: RuntimePipeline
  dataWrite?: DataWriteHook
  adapter?: ResourceAdapter
}

export function installSprindle<TApp extends Hono<any, any>>(
  app: TApp,
  manifest: FileRouteManifest,
  options: SprindleInstallOptions = {},
): TApp {
  const groups = compileManifest(manifest)
  const operations = new Map<object, ResourceOperations>()
  for (const group of groups) {
    for (const { route, resource, sourcePath } of group.methods.values()) {
      if (route.kind === 'route' || !resource) continue
      const { adapterScope, entity, source, read } = resource
      if (operations.has(adapterScope)) continue
      const resolved = source ?? options.adapter?.(entity, read)
      if (resolved) operations.set(adapterScope, resolved)
      else if (!route.config.run) throw new Error(`${sourcePath}: "${entity.name}" needs a resource source or adapter.`)
    }
  }

  const logger = options.logger
  if (logger) {
    app.use('*', async (c, next) => {
      c.set(LOGGER_KEY, logger)
      await next()
    })
  }
  for (const group of groups) {
    const { httpPath, methods, parameters } = group
    const head = methods.get('HEAD')
    if (head) {
      const headMiddleware = head.route.kind === 'route' ? head.route.config.middleware ?? [] : []
      const handlers = [...headMiddleware, requestHandler(head, parameters, options, operations)]
      app.on(['GET'], [httpPath], ...handlers.map((handler): MiddlewareHandler =>
        (c, next) => c.req.method === 'HEAD' ? handler(c, next) : next(),
      ))
    }
    for (const [method, endpoint] of methods) {
      if (method === 'HEAD') continue
      const middleware = endpoint.route.kind === 'route' ? endpoint.route.config.middleware ?? [] : []
      app.on([method], [httpPath], ...middleware, requestHandler(endpoint, parameters, options, operations))
    }
  }
  for (const { httpPath, methods } of groups) {
    const allowed = new Set(methods.keys())
    if (allowed.has('GET')) allowed.add('HEAD')
    allowed.add('OPTIONS')
    const allow = [...allowed].sort().join(', ')
    if (!methods.has('OPTIONS')) {
      app.on('OPTIONS', httpPath, (c) => c.body(null, 204, { Allow: allow }))
    }
    app.all(httpPath, (c) => c.json(toErrorEnvelope(new HttpError(405, 'method_not_allowed')), 405, { Allow: allow }))
  }
  return app
}

type BaseArgs = RequestArgs<RuntimeScope>
type EnteredLayer = { pipeline: RuntimePipeline; args: BaseArgs }

function hooks<T>(value: Hooks<T> | undefined): readonly T[] {
  if (value === undefined) return []
  return Array.isArray(value) ? value : [value as T]
}

function normalizeIssues(issues: Issues): ErrorIssue[] {
  return [issues].flat().map((issue) => typeof issue === 'string' ? { path: [], message: issue } : issue)
}

async function runBefore(pipeline: RuntimePipeline, args: RuntimeArgs, resource: boolean) {
  const { state } = args
  for (const hook of hooks(pipeline.before)) {
    const patch = await hook(args)
    if (!patch) continue
    const next = { ...patch }
    if (resource && 'where' in state && Array.isArray(state.where) && 'where' in next) {
      next.where = next.where == null ? state.where : [...state.where, ...[next.where].flat()]
    }
    if (resource && 'values' in state && 'values' in next) {
      next.values = Object.assign({}, state.values, next.values)
    }
    Object.assign(state, next)
  }
}

async function runAuthorize(pipeline: RuntimePipeline, args: BaseArgs) {
  for (const hook of hooks(pipeline.authorize)) {
    const result = await hook(args)
    if (result instanceof Response) return result
    if (result) throw new HttpError(403, 'forbidden', { issues: normalizeIssues(result) })
  }
}

async function runValidate(pipeline: RuntimePipeline, args: RuntimeArgs) {
  for (const hook of hooks(pipeline.validate)) {
    const result = await hook(args)
    if (result) throw validationError(normalizeIssues(result))
  }
}

async function runAfter(pipeline: RuntimePipeline, args: RuntimeArgs, response: Response) {
  for (const hook of hooks(pipeline.after)) {
    response = await hook({ ...args, response }) ?? response
  }
  return response
}

async function runError(pipeline: RuntimePipeline, args: BaseArgs & { input?: unknown; query?: unknown; state?: object; error: unknown }) {
  for (const hook of hooks(pipeline.error)) {
    const response = await hook(args)
    if (response) return response
  }
}

function memoizeIdentity(resolve: () => unknown) {
  let identity: Promise<unknown> | undefined
  return () => (identity ??= Promise.resolve().then(resolve))
}

async function parseInput<T>(schema: z.ZodType<T>, value: unknown): Promise<T> {
  try {
    return await schema.parseAsync(value)
  } catch (error) {
    if (isZodError(error)) throw validationError(zodErrorIssues(error))
    throw error
  }
}

async function jsonBody(c: Context): Promise<unknown> {
  try {
    return await c.req.json()
  } catch (error) {
    if (error instanceof SyntaxError) throw validationError('Invalid JSON body.')
    throw error
  }
}

function requestHandler(
  endpoint: CompiledEndpoint,
  parameters: string[],
  options: SprindleInstallOptions,
  operations: Map<object, ResourceOperations>,
) {
  const { route, resource } = endpoint
  const source = resource && operations.get(resource.adapterScope)
  const listQuery = route.kind === 'list'
    ? resolveListQuery(route.config.query, resource?.read?.query, resource?.read?.defaultSort?.order)
    : undefined
  const listFields = new Set(listQuery?.schemas.flatMap((schema) => schema instanceof z.ZodObject ? Object.keys(schema.shape) : []))
  const { status } = resolveResponse(route)

  return async (c: Context) => {
    const params: BaseArgs['params'] = Object.create(null)
    const entered: EnteredLayer[] = []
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
      if (options.pipeline) {
        const denied = await runAuthorize(options.pipeline, args)
        if (denied) return denied
      }

      for (const [scopeIndex, scope] of endpoint.scopes.entries()) {
        const parent = args
        const resolve = scope.identity
        const identity = resolve ? memoizeIdentity(() => resolve(parent)) : parent.identity
        args = { ...parent, identity }
        entered.push({ pipeline: scope, args })
        const patch = await scope.context?.(args)
        args.context = { ...parent.context, ...patch }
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
        if (config.query) parsed.query = await parseInput(config.query, c.req.query())
        state = await config.state?.({ ...args, ...parsed }) ?? {}
      } else if (listQuery) {
        const requested = c.req.query()
        const raw: Record<string, string> = {
          ...(requested.sort === undefined ? listQuery.defaults : { sort: listQuery.defaults?.sort }),
          ...requested,
        }
        const [first, ...rest] = listQuery.schemas
        const inputFor = (schema: z.ZodType) => schema instanceof z.ZodObject && schema.def.catchall instanceof z.ZodNever
          ? Object.fromEntries(Object.entries(raw).filter(([key]) => !listFields.has(key) || Object.hasOwn(schema.shape, key)))
          : raw
        let query = await parseInput(first, inputFor(first))
        for (const schema of rest) {
          const additions = await parseInput(schema, inputFor(schema))
          const fields = Object.entries(additions).filter(([key, value]) =>
            !Object.hasOwn(query, key) || value !== raw[key] || (schema instanceof z.ZodObject && Object.hasOwn(schema.shape, key)),
          )
          query = { ...query, ...Object.fromEntries(fields) }
        }
        state = { query, where: [] } satisfies ListState
      } else if (route.kind === 'create' || route.kind === 'update') {
        const entity = resource!.entity
        const operation = route.kind
        const input = await parseInput(entity.schemas[operation]!, await jsonBody(c))
        const values = await options.dataWrite?.({ c, entity, context: args.context, identity: args.identity, operation }) ?? {}
        state = operation === 'create' ? { input, values } : { id: params[endpoint.param!], input, values, where: [] }
      } else {
        state = { id: params[endpoint.param!], where: [] }
      }

      const ready = state
      const layerArgs = (base: BaseArgs): RuntimeArgs => ({ ...base, ...parsed, state: ready })
      for (const layer of entered) {
        await runBefore(layer.pipeline, layerArgs(layer.args), route.kind !== 'route')
      }
      for (const layer of entered) {
        await runValidate(layer.pipeline, layerArgs(layer.args))
      }

      const complete = layerArgs(args)
      let response = route.kind === 'route'
        ? toResponse(c, await route.config.action(complete), status)
        : await runResource(route, complete, source, resource!, enrichment ?? args, status)
      for (const layer of [...entered].reverse()) {
        response = await runAfter(layer.pipeline, layerArgs(layer.args), response)
      }
      return response
    } catch (cause) {
      let error = cause
      for (let index = entered.length - 1; index >= 0; index--) {
        const layer = entered[index]
        try {
          const response = await runError(layer.pipeline, { ...layer.args, ...parsed, state, error })
          if (response) return response
        } catch (hookError) {
          error = hookError
        }
      }
      if (isHttpError(error)) return c.json(toErrorEnvelope(error), error.status as ContentfulStatusCode)
      throw error instanceof Error ? error : new Error('Sprindle request failed.', { cause: error })
    }
  }
}

function toResponse(c: Context, value: unknown, status: number) {
  if (value instanceof Response) return value
  if (BODYLESS_STATUSES.has(status)) return c.body(null, status as 204 | 205 | 304)
  return c.json(value as object, status as ContentfulStatusCode)
}

async function runResource(
  route: Exclude<RuntimeRoute, { kind: 'route' }>,
  args: RuntimeArgs,
  source: ResourceOperations | undefined,
  resource: CompiledResource,
  enrichment: BaseArgs,
  status: number,
) {
  const { c, state } = args
  const { entity, enrich } = resource
  const select = resolveSelectSchema(resource)!

  async function project(record: unknown) {
    if (!enrich) return record
    try {
      return await enrich.run(record, enrichment)
    } catch (error) {
      if (isZodError(error)) throw new Error(`Enrichment for "${entity.name}" failed schema validation.`, { cause: error })
      throw error
    }
  }

  async function parseRecord(record: unknown) {
    const result = await select.safeParseAsync(record)
    if (!result.success) throw new Error(`Select schema for "${entity.name}" rejected record.`, { cause: result.error })
    return result.data
  }

  if (route.kind === 'list') {
    const listState = state as ListState
    const { page, pageSize } = listState.query
    const { run, enrich: enrichList } = route.config
    const result = run ? await run(args) : await source!.list(listState)
    const records = await Promise.all(result.data.map(project))
    const enriched = await enrichList?.(records, args) ?? records
    const data = await Promise.all(enriched.map(parseRecord))
    return toResponse(c, { data, meta: { page, pageSize, total: result.total }, ...(result.context ? { context: result.context } : {}) }, status)
  }
  if (route.kind === 'delete') {
    const { run } = route.config
    if ((run ? await run(args) : await source!.delete(state as DetailState)) === false) throw notFound()
    return toResponse(c, { ok: true }, status)
  }

  const { run, enrich: enrichRecord } = route.config
  let record: unknown
  if (run) record = await run(args)
  else if (route.kind === 'create') record = await source!.create(state as CreateState<Record<string, unknown>>)
  else if (route.kind === 'update') record = await source!.update(state as UpdateState<Record<string, unknown>>)
  else record = await source!.detail(state as DetailState)
  if (record == null && route.kind !== 'create') throw notFound()
  const projected = await project(record)
  const data = await parseRecord(await enrichRecord?.(projected, args) ?? projected)
  return toResponse(c, { data }, status)
}

export function requestContext(): MiddlewareHandler {
  return async (c, next) => {
    const requestId = c.req.header('x-request-id') || crypto.randomUUID()
    c.set(REQUEST_ID_KEY, requestId)
    c.header('x-request-id', requestId)
    await next()
  }
}

export function sprindleOnError(error: Error, c: Context) {
  if (isHttpError(error)) return c.json(toErrorEnvelope(error), error.status as ContentfulStatusCode)
  const logger: Logger = c.get(LOGGER_KEY) ?? consoleLogger
  logger.error({ requestId: c.get(REQUEST_ID_KEY), method: c.req.method, path: c.req.path, error }, 'Sprindle request failed.')
  return c.json(toErrorEnvelope(new HttpError(500, 'internal_error')), 500)
}

export function sprindleNotFound(c: Context) {
  const error = notFound()
  return c.json(toErrorEnvelope(error), error.status as ContentfulStatusCode)
}
