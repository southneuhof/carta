import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, extname, join, relative, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const workspaceRoot = fileURLToPath(new URL('..', import.meta.url))
const require = createRequire(new URL('../packages/loom/package.json', import.meta.url))
const ts = require('typescript'), { parse } = require('vue/compiler-sfc')

const webForbidden = ['@southneuhof/api', 'hono', 'drizzle-orm']
const apps = ['apps', '@southneuhof/api', '@southneuhof/framework-web']
const boundaries = {
  'apps/web': webForbidden,
  'packages/loom': ['@southneuhof/sprindle', ...apps],
  'packages/sprindle': ['@southneuhof/loom', ...apps],
}
const packagePaths = { 'apps/api': '@southneuhof/api', 'packages/loom': '@southneuhof/loom', 'packages/sprindle': '@southneuhof/sprindle' }
const tsRequirements = {
  'apps/web/tsconfig.app.json': ['strictNullChecks', 'strictTemplates', 'checkUnknownProps', 'checkUnknownSlots', 'checkUnknownComponents'],
  'packages/loom/tsconfig.json': ['strict', 'strictTemplates', 'checkUnknownProps', 'checkUnknownSlots'],
  'apps/api/tsconfig.json': ['strict'],
  'packages/sprindle/tsconfig.json': ['strict'],
}
const skipped = new Set(['node_modules', 'dist', 'coverage'])
const cycleIgnored = new Set(['__tests__', '__type-tests__', 'test'])
const isWithin = (p, base) => p === base || p.startsWith(`${base}/`)

function* sourceFiles(root, dir) {
  const full = join(root, dir)
  if (!existsSync(full)) return
  for (const entry of readdirSync(full, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || skipped.has(entry.name)) continue
    const path = `${dir}/${entry.name}`
    if (entry.isDirectory()) yield* sourceFiles(root, path)
    else if (entry.isFile() && /^(?:\.[cm]?[jt]sx?|\.vue)$/.test(extname(path))) yield path
  }
}

function collectImports(source, path, offset = 0) {
  const found = [], script = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true)
  const visit = (node) => {
    let spec, runtime = false
    if (ts.isImportDeclaration(node) && ts.isStringLiteralLike(node.moduleSpecifier)) {
      spec = node.moduleSpecifier
      const clause = node.importClause
      runtime = !clause?.isTypeOnly && (!clause || Boolean(clause.name) || Boolean(clause.namedBindings && (ts.isNamespaceImport(clause.namedBindings) || clause.namedBindings.elements.some((e) => !e.isTypeOnly))))
    } else if (ts.isExportDeclaration(node) && node.moduleSpecifier && ts.isStringLiteralLike(node.moduleSpecifier)) {
      spec = node.moduleSpecifier
      runtime = !node.isTypeOnly
    } else if (ts.isExternalModuleReference(node) && ts.isStringLiteralLike(node.expression)) {
      spec = node.expression
    } else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument) && ts.isStringLiteralLike(node.argument.literal)) {
      spec = node.argument.literal
    } else if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword || (ts.isIdentifier(node.expression) && node.expression.text === 'require')) && node.arguments[0] && ts.isStringLiteralLike(node.arguments[0])) {
      spec = node.arguments[0]
    }
    if (spec) found.push([spec.text, offset + script.getLineAndCharacterOfPosition(spec.getStart(script)).line + 1, runtime])
    ts.forEachChild(node, visit)
  }
  visit(script)
  return found
}

function moduleImports(source, path) {
  if (!path.endsWith('.vue')) return collectImports(source, path)
  const { script, scriptSetup } = parse(source, { filename: path }).descriptor
  return [script, scriptSetup].filter(Boolean).flatMap((b) =>
    b.src ? [[b.src, b.loc.start.line, true]] : collectImports(b.content, `${path}.${b.lang ?? 'js'}`, b.loc.start.line - 1))
}

function resolveLocal(from, spec) {
  if (!spec.startsWith('.')) return undefined
  const base = resolve(dirname(from), spec)
  for (const candidate of [base, `${base}.ts`, `${base}.vue`, join(base, 'index.ts')]) {
    try { if (statSync(candidate).isFile()) return candidate } catch {}
  }
}

export function checkWorkspace(root = workspaceRoot) {
  const diagnostics = []
  for (const [path, required] of Object.entries(tsRequirements)) {
    const file = join(root, path)
    const { config, error } = ts.readConfigFile(file, ts.sys.readFile)
    const parsed = ts.getParsedCommandLineOfConfigFile(file, {}, { ...ts.sys, readDirectory: () => [], onUnRecoverableConfigFileDiagnostic: () => {} })
    if (error || !parsed) { diagnostics.push(`${path}:1: cannot read TypeScript compiler options`); continue }
    const opts = { ...parsed.options, ...config.vueCompilerOptions }
    for (const key of required) if (opts[key] !== true) diagnostics.push(`${path}:1: ${key} must be enabled`)
    if (opts.strict === true && opts.strictNullChecks === false) diagnostics.push(`${path}:1: strictNullChecks must be enabled`)
  }
  const manifest = JSON.parse(readFileSync(join(root, 'apps/web/package.json'), 'utf8'))
  for (const section of ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies']) {
    for (const [name, version] of Object.entries(manifest[section] ?? {})) {
      if (webForbidden.includes(name) || webForbidden.includes(version.match(/^npm:(.+)@[^@]+$/)?.[1])) diagnostics.push(`apps/web/package.json:1: ${section} must not include ${name}`)
    }
  }
  const loomRoot = resolve(root, 'packages/loom/src')
  const loomGraph = new Map()
  for (const [dir, forbidden] of Object.entries(boundaries)) {
    for (const path of sourceFiles(root, dir)) {
      const imports = moduleImports(readFileSync(join(root, path), 'utf8'), path)
      for (const [spec, line] of imports) {
        const target = spec.startsWith('.') ? relative(root, resolve(root, dirname(path), spec)).replaceAll('\\', '/') : spec
        if (forbidden.some((b) => isWithin(target, b)) || Object.entries(packagePaths).some(([d, n]) => forbidden.includes(n) && isWithin(target, d))) {
          diagnostics.push(`${path}:${line}: ${dir} must not import ${spec}`)
        }
      }
      if (dir === 'packages/loom' && isWithin(path, 'packages/loom/src') && (path.endsWith('.ts') || path.endsWith('.vue')) && !path.split('/').some((seg) => cycleIgnored.has(seg))) {
        const full = resolve(root, path)
        loomGraph.set(full, imports.filter(([, , runtime]) => runtime).map(([spec]) => resolveLocal(full, spec)).filter(Boolean))
      }
    }
  }
  const state = new Map()
  const stack = []
  const visit = (file) => {
    state.set(file, 'visiting')
    stack.push(file)
    for (const next of loomGraph.get(file) ?? []) {
      const s = state.get(next)
      if (s === 'visiting') {
        const chain = [...stack.slice(stack.indexOf(next)), next].map((p) => relative(loomRoot, p).replaceAll('\\', '/')).join(' -> ')
        diagnostics.push(`packages/loom/src/${relative(loomRoot, file).replaceAll('\\', '/')}:1: runtime import cycle: ${chain}`)
      } else if (!s) visit(next)
    }
    stack.pop()
    state.set(file, 'done')
  }
  for (const file of loomGraph.keys()) if (!state.has(file)) visit(file)
  return diagnostics.sort()
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const diagnostics = checkWorkspace()
  if (diagnostics.length) { console.error(diagnostics.join('\n')); process.exitCode = 1 }
  else console.log('Surface architecture checks passed.')
  if (!process.exitCode && process.argv.includes('--check-catalog')) {
    const { buildFrameworkCatalogs } = await import('./generate-framework-catalog.mjs')
    for (const { path, content } of buildFrameworkCatalogs()) {
      const label = relative(workspaceRoot, path)
      if (!existsSync(path) || readFileSync(path, 'utf8') !== content) {
        console.error(`Framework catalog is out of date: ${label}. Run pnpm run catalog:generate.`)
        process.exitCode = 1
      }
    }
    if (!process.exitCode) console.log('Framework catalogs are up to date.')
  }
}
