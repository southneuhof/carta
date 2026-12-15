import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import type { Stats } from 'node:fs'
import { mkdir, readdir, readFile, rename, rmdir, unlink, writeFile } from 'node:fs/promises'
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { watch } from 'chokidar'
import type { OpenApiDocument } from './openapi.js'
import { compareRoutePaths, isPathParameter, isStaticSegment } from './manifest.js'

const SCOPE_FILE = '+scope.ts', SERVER_FILE = '+server.ts'
const toPosix = (filePath: string) => filePath.split(sep).join('/')
const hasCode = (error: unknown, code: string) => error instanceof Error && 'code' in error && error.code === code
const ignoredDir = (name: string) => name.startsWith('.') || name === 'node_modules' || name === '__tests__'

interface RouteDirectory {
  relativeDir: string; httpPath: string; parameters: string[]; parentScopes: readonly string[]; scopePath?: string; serverPath?: string
}
interface GenerateOptions { root: string; routesDir: string; outDir?: string }

async function optional<T>(read: () => Promise<T>) {
  try { return await read() } catch (error) { if (!hasCode(error, 'ENOENT')) throw error }
}

function routeSegment(name: string, directory: string) {
  if (/^\([^()[\]/]+\)$/.test(name)) return ''
  if (name.startsWith('[') && name.endsWith(']') && isPathParameter(name.slice(1, -1))) return `:${name.slice(1, -1)}`
  if (/[()[\]]/.test(name) || !isStaticSegment(name)) throw new Error(`${directory}: invalid route segment "${name}".`)
  return name
}

async function discoverRoutes(routesDir: string): Promise<RouteDirectory[]> {
  const discovered: RouteDirectory[] = []
  async function walk(dir: string, segments: readonly string[], parentScopes: readonly string[]) {
    const entries = (await optional(() => readdir(dir, { withFileTypes: true })) ?? []).sort((a, b) => a.name < b.name ? -1 : Number(a.name > b.name))
    const files = new Set(entries.filter((e) => e.isFile()).map((e) => e.name))
    const scopePath = files.has(SCOPE_FILE) ? join(dir, SCOPE_FILE) : undefined
    const serverPath = files.has(SERVER_FILE) ? join(dir, SERVER_FILE) : undefined
    if (scopePath || serverPath) {
      const parameters = segments.filter((s) => s.startsWith(':')).map((s) => s.slice(1))
      if (new Set(parameters).size !== parameters.length) throw new Error(`${dir}: duplicate path parameter.`)
      discovered.push({ relativeDir: relative(routesDir, dir), httpPath: `/${segments.join('/')}`, parameters, parentScopes, scopePath, serverPath })
    }
    const scopes = scopePath ? [...parentScopes, scopePath] : parentScopes
    for (const entry of entries) {
      if (!entry.isDirectory() || ignoredDir(entry.name)) continue
      const child = join(dir, entry.name)
      const segment = routeSegment(entry.name, child)
      await walk(child, segment ? [...segments, segment] : segments, scopes)
    }
  }
  await walk(routesDir, [], [])
  return discovered.sort((a, b) => compareRoutePaths(a.httpPath, b.httpPath))
}

function projectRelativeRoutes(root: string, routesDir: string) {
  const path = relative(root, resolve(root, routesDir))
  if (path === '..' || path.startsWith(`..${sep}`) || isAbsolute(path)) throw new Error(`"${routesDir}" is outside the project root.`)
  return path
}

const importPath = (from: string, to: string) => {
  const path = toPosix(relative(dirname(from), to)).replace(/\.ts$/, '.js')
  return JSON.stringify(path.startsWith('../') ? path : `./${path}`)
}

async function writeChanged(path: string, content: string) {
  if (await optional(() => readFile(path, 'utf8')) === content) return
  await mkdir(dirname(path), { recursive: true })
  const temp = `${path}.${randomUUID()}.tmp`
  try { await writeFile(temp, content); await rename(temp, path) } catch (error) { await optional(() => unlink(temp)); throw error }
}

export const writeOpenApiFile = (filePath: string, document: OpenApiDocument) =>
  writeChanged(filePath, `${JSON.stringify(document, null, 2)}\n`)

async function removeStaleTypes(dir: string, expected: ReadonlySet<string>) {
  const entries = await optional(() => readdir(dir, { withFileTypes: true }))
  if (!entries) return true
  let empty = true
  for (const entry of entries) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) { if (!await removeStaleTypes(path, expected)) empty = false }
    else if (entry.name === '$types.d.ts' && !expected.has(path)) await optional(() => unlink(path))
    else empty = false
  }
  if (!empty) return false
  try { await rmdir(dir) } catch (error) { if (hasCode(error, 'ENOTEMPTY')) return false; if (!hasCode(error, 'ENOENT')) throw error }
  return true
}

function declaration(path: string, { parentScopes, scopePath, parameters }: RouteDirectory) {
  const scopes = scopePath ? [...parentScopes, scopePath] : parentScopes
  const names = scopes.map((_, i) => `scope${i}`)
  const parent = names.slice(0, parentScopes.length).reduce((acc, s) => `MergeScopes<${acc}, typeof ${s}>`, 'ScopeView')
  const imports = [
    "import type { MergeScopes, RouteArgs as SprindleRouteArgs, ScopeView, WithParams } from '@southneuhof/sprindle'",
    ...scopes.map((s, i) => `import type ${names[i]} from ${importPath(path, s)}`),
  ].join('\n')
  return `${imports}

type Params = { ${parameters.map((n) => `${n}: string`).join(', ')} }
type Parent = ${parent}
export type ParentScope = WithParams<Parent, Params>
export type Scope = WithParams<${scopePath ? `MergeScopes<Parent, typeof ${names.at(-1)}>` : 'Parent'}, Params>
export type RouteArgs = SprindleRouteArgs<Scope>
`
}

export async function generateRoutes({ root, routesDir, outDir = '.sprindle' }: GenerateOptions) {
  const project = resolve(root)
  const routePath = projectRelativeRoutes(project, routesDir)
  const directories = await discoverRoutes(join(project, routePath))
  const output = resolve(project, outDir)
  const types = join(output, 'types'), manifest = join(output, 'routes.ts')
  const imports = new Map<string, string>()
  const binding = (path: string, type: 'scope' | 'server') => {
    const prev = imports.get(path)
    if (prev) return prev
    const name = `${type}${imports.size}`
    imports.set(path, name)
    return name
  }

  const entries: string[] = []
  const expected = new Set<string>()
  for (const directory of directories) {
    const { relativeDir, parentScopes, scopePath, serverPath, httpPath } = directory
    const path = join(types, routePath, relativeDir, '$types.d.ts')
    expected.add(path)
    await writeChanged(path, declaration(path, directory))
    if (!serverPath) continue
    const scopes = scopePath ? [...parentScopes, scopePath] : parentScopes
    entries.push(`  {\n    httpPath: ${JSON.stringify(httpPath)},\n    sourcePath: ${JSON.stringify(toPosix(relative(project, serverPath)))},\n    scopes: [${scopes.map((s) => binding(s, 'scope')).join(', ')}],\n    handlers: ${binding(serverPath, 'server')},\n  },`)
  }

  const importLines = [
    "import type { InferRouteContract } from '@southneuhof/sprindle'",
    ...[...imports].map(([p, name]) => `import ${name.startsWith('server') ? '* as ' : ''}${name} from ${importPath(manifest, p)}`),
  ].join('\n')
  await writeChanged(manifest, `${importLines}

export const manifest = [
${entries.join('\n')}${entries.length ? '\n' : ''}] as const

export type RouteContract = InferRouteContract<typeof manifest>
`)
  await removeStaleTypes(types, expected)
}

interface WatchOptions extends GenerateOptions { onBuild?: () => void; onError?: (error: unknown) => void }

export async function watchRoutes(options: WatchOptions) {
  const routesDir = resolve(options.root, projectRelativeRoutes(options.root, options.routesDir))
  const { onBuild, onError = console.error } = options
  let timer: ReturnType<typeof setTimeout> | undefined, running: Promise<void> | undefined, pending = false, closed = false

  const build = () => {
    if (closed || running || !pending) return
    pending = false
    running = generateRoutes(options).then(onBuild).catch(onError).finally(() => { running = undefined; build() })
  }

  const watcher = watch(routesDir, {
    ignoreInitial: true,
    followSymlinks: false,
    ignored: (path: string, stats?: Stats) => {
      const parts = relative(routesDir, path).split(sep).filter(Boolean)
      return parts.some(ignoredDir) || Boolean(stats?.isFile() && ![SCOPE_FILE, SERVER_FILE].includes(parts.at(-1) ?? ''))
    },
  })
  const close = async () => { closed = true; clearTimeout(timer); await watcher.close(); await running }

  watcher.on('all', () => { clearTimeout(timer); timer = setTimeout(() => { pending = true; build() }, 50) })
  watcher.on('error', onError)
  try {
    await once(watcher, 'ready')
    pending = true
    build()
    await running
  } catch (error) {
    await close()
    throw error
  }
  return { close }
}
