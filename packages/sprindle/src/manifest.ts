import { z } from 'zod'
import { isEntity, type Entity } from './entity.js'
import {
  baseListQueryShape, httpMethods, isRouteDefinition, isScopeDefinition, listQuerySchema,
  type HttpMethod, type ListPolicy, type ResourceOperations, type RuntimeRoute, type RuntimeScopeConfig, type ScopeReadConfig,
} from './routes.js'

export interface FileRouteManifestEntry { httpPath: string; sourcePath: string; scopes: readonly unknown[]; handlers: Record<string, unknown> }
export type FileRouteManifest = readonly FileRouteManifestEntry[]
export interface CompiledResource {
  entity: Entity; source?: ResourceOperations; read?: ScopeReadConfig
  enrich?: RuntimeScopeConfig['enrich']; enrichScopeIndex?: number; adapterScope: object
}
export interface CompiledEndpoint { sourcePath: string; scopes: RuntimeScopeConfig[]; resource?: CompiledResource; route: RuntimeRoute; param?: string }
export interface PathGroup { httpPath: string; parameters: string[]; methods: Map<HttpMethod, CompiledEndpoint>; sourcePath: string }

export const PATH_PARAM_PATTERN = /:([A-Za-z_][A-Za-z0-9_]*)/g
export const BODYLESS_STATUSES = new Set([204, 205, 304])
const resourceMethods = { list: 'GET', detail: 'GET', create: 'POST', update: 'PATCH', delete: 'DELETE' } satisfies Record<Exclude<RuntimeRoute['kind'], 'route'>, HttpMethod>

export const isPathParameter = (name: string) => /^[A-Za-z_][A-Za-z0-9_]*$/.test(name)
export const isStaticSegment = (segment: string) => /^[^/:*{}[\]?#\\]+$/.test(segment) && segment !== '.' && segment !== '..'
export const resolveSelectSchema = (resource?: CompiledResource) => resource?.enrich?.schema ?? resource?.entity.schemas.select

export function compareRoutePaths(left: string, right: string) {
  const a = left.split('/'), b = right.split('/')
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    const diff = Number(a[i].startsWith(':')) - Number(b[i].startsWith(':'))
    if (diff) return diff
  }
  return b.length - a.length || (left < right ? -1 : Number(left > right))
}

export function resolveResponse(route: RuntimeRoute) {
  const { response } = route.config
  const declared = response instanceof z.ZodType ? { schema: response } : response
  return { ...declared, status: declared?.status ?? (route.kind === 'create' ? 201 : 200) }
}

export function resolveListQuery(query?: ListPolicy | z.ZodType, inherited?: z.ZodType, defaultSortOrder?: 'asc' | 'desc'): {
  schemas: [z.ZodType, ...z.ZodType[]]
  defaults?: { sort?: string; order?: 'asc' | 'desc' }
} {
  if (!query || query instanceof z.ZodType) {
    const schemas: [z.ZodType, ...z.ZodType[]] = query ? (inherited ? [inherited, query] : [query]) : [inherited ?? listQuerySchema]
    return { schemas, ...(defaultSortOrder === undefined ? {} : { defaults: { order: defaultSortOrder } }) }
  }
  const order = query.defaultOrder ?? (query.defaultSort === undefined ? defaultSortOrder : undefined)
  const filters = z.object(Object.fromEntries(Object.entries(query.enumFilters ?? {})
    .filter(([key]) => !Object.hasOwn(baseListQueryShape, key))
    .map(([key, values]) => [key, z.enum(values).optional()])))
  return {
    schemas: [inherited ?? listQuerySchema, filters],
    defaults: { ...(query.defaultSort === undefined ? {} : { sort: query.defaultSort }), ...(order === undefined ? {} : { order }) },
  }
}

export function compileManifest(manifest: FileRouteManifest): PathGroup[] {
  const groups = new Map<string, PathGroup>()
  for (const entry of manifest) {
    const { sourcePath } = entry
    const httpPath = entry.httpPath.replace(/\/+$/, '') || '/'
    if (!entry.httpPath.startsWith('/')) throw new Error(`${sourcePath}: invalid route path "${entry.httpPath}".`)
    const segments = httpPath === '/' ? [] : httpPath.slice(1).split('/')
    const parameters: string[] = []
    for (const seg of segments) {
      if (seg.startsWith(':') && isPathParameter(seg.slice(1))) parameters.push(seg.slice(1))
      else if (!isStaticSegment(seg)) throw new Error(`${sourcePath}: invalid path segment "${seg}".`)
    }
    if (new Set(parameters).size !== parameters.length) throw new Error(`${sourcePath}: duplicate path parameter.`)

    const scopes: RuntimeScopeConfig[] = []
    let resource: CompiledResource | undefined
    for (const [scopeIndex, scope] of entry.scopes.entries()) {
      if (!isScopeDefinition(scope)) throw new Error(`${sourcePath}: invalid scope definition.`)
      const { config } = scope
      scopes.push(config)
      if (config.entity !== undefined || config.read || config.source || config.enrich) {
        if (config.entity !== undefined && !isEntity(config.entity)) throw new Error(`${sourcePath}: use defineEntity in the entity scope.`)
        if (config.entity === undefined && !resource) throw new Error(`${sourcePath}: read, source, and enrich require an entity scope.`)
        const reset = config.entity !== undefined
        resource = {
          entity: reset ? config.entity! : resource!.entity,
          source: reset ? config.source : (config.source ?? resource!.source),
          read: reset ? config.read : (config.read ?? resource!.read),
          enrich: reset ? config.enrich : (config.enrich ?? resource!.enrich),
          enrichScopeIndex: config.enrich ? scopeIndex : reset ? undefined : resource!.enrichScopeIndex,
          adapterScope: reset || config.read || config.source ? scope : resource!.adapterScope,
        }
      }
    }

    const key = segments.map((s) => s.startsWith(':') ? ':' : s).join('/')
    const group = groups.get(key) ?? { httpPath, parameters, methods: new Map<HttpMethod, CompiledEndpoint>(), sourcePath }
    if (group.httpPath !== httpPath) throw new Error(`${sourcePath}: parameter names for ${httpPath} conflict with ${group.sourcePath}.`)
    for (const method of httpMethods) {
      if (!Object.hasOwn(entry.handlers, method)) continue
      const route = entry.handlers[method]
      if (!isRouteDefinition(route)) throw new Error(`${sourcePath}: ${method} must use a Sprindle route helper.`)
      const previous = group.methods.get(method)
      if (previous) throw new Error(`${sourcePath}: duplicate ${method} ${httpPath}; also ${previous.sourcePath}.`)
      if (route.kind !== 'route') {
        if (resourceMethods[route.kind] !== method) throw new Error(`${sourcePath}: ${route.kind} cannot be exported as ${method}.`)
        if (!resource) throw new Error(`${sourcePath}: ${route.kind} needs an entity scope.`)
        if ((route.kind === 'create' || route.kind === 'update') && !resource.entity.schemas[route.kind]) {
          throw new Error(`${sourcePath}: ${route.kind} needs a write schema for "${resource.entity.name}".`)
        }
      }
      const param = route.kind === 'detail' || route.kind === 'update' || route.kind === 'delete' ? (route.config.param ?? 'id') : undefined
      if (param && !parameters.includes(param)) throw new Error(`${sourcePath}: ${route.kind} needs parameter "${param}".`)
      group.methods.set(method, { sourcePath, scopes, resource, route, param })
    }
    groups.set(key, group)
  }
  return [...groups.values()].filter(({ methods }) => methods.size).sort((a, b) => compareRoutePaths(a.httpPath, b.httpPath))
}
