import { readFileSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, extname, join, relative, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const workspaceRoot = fileURLToPath(new URL('..', import.meta.url))
const require = createRequire(new URL('../packages/loom/package.json', import.meta.url))
const [ts, { parse }] = [require('typescript'), require('vue/compiler-sfc')]

const web = 'apps/web'
const webForbidden = ['@southneuhof/api', 'hono', 'drizzle-orm']
const [loom, sprindle] = ['@southneuhof/loom', '@southneuhof/sprindle']
const apps = ['apps', '@southneuhof/api', '@southneuhof/framework-web']
const boundaries = {
  [web]: webForbidden,
  'packages/loom': [sprindle, ...apps],
  'packages/sprindle': [loom, ...apps],
  'packages/spool': [loom, sprindle, ...apps],
  'packages/utilities': [loom, sprindle, ...apps],
}
const packagePaths = { 'apps/api': '@southneuhof/api', 'packages/loom': loom, 'packages/sprindle': sprindle }
const compilerSettings = {
  'apps/web/tsconfig.app.json': ['strictNullChecks', 'strictTemplates', 'checkUnknownProps', 'checkUnknownSlots', 'checkUnknownComponents'],
  'packages/loom/tsconfig.json': ['strict', 'strictTemplates', 'checkUnknownProps', 'checkUnknownSlots'],
  'apps/api/tsconfig.json': ['strict'], 'packages/sprindle/tsconfig.json': ['strict'],
  'packages/spool/tsconfig.json': ['strict', 'noUncheckedIndexedAccess', 'exactOptionalPropertyTypes'],
  'packages/utilities/tsconfig.json': ['strict'],
}
const isWithin = (p, b) => p === b || p.startsWith(b + '/')

function* sourceFiles(root, dir) {
  for (const e of readdirSync(join(root, dir), { withFileTypes: true })) {
    if (e.name.startsWith('.') || e.name === 'node_modules' || e.name === 'dist' || e.name === 'coverage') continue
    const path = `${dir}/${e.name}`
    if (e.isDirectory()) yield* sourceFiles(root, path)
    if (e.isFile() && /^(?:\.[cm]?[jt]sx?|\.vue)$/.test(extname(path))) yield path
  }
}

function* imports(source, path, offset = 0) {
  const script = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true)
  function* visit(node) {
    const spec = ts.isImportDeclaration(node) || ts.isExportDeclaration(node) ? node.moduleSpecifier
      : ts.isExternalModuleReference(node) ? node.expression
      : ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument) ? node.argument.literal
      : ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword || (ts.isIdentifier(node.expression) && node.expression.text === 'require')) ? node.arguments[0]
      : undefined
    if (spec && ts.isStringLiteralLike(spec)) yield [spec.text, offset + script.getLineAndCharacterOfPosition(spec.getStart(script)).line + 1]
    for (const child of node.getChildren(script)) yield* visit(child)
  }
  yield* visit(script)
}

function moduleImports(source, path) {
  if (!path.endsWith('.vue')) return imports(source, path)
  const { script, scriptSetup } = parse(source, { filename: path }).descriptor
  return [script, scriptSetup].filter(Boolean).flatMap((b) => b.src ? [[b.src, b.loc.start.line]] : [...imports(b.content, `${path}.${b.lang ?? 'js'}`, b.loc.start.line - 1)])
}

export function checkWorkspace(root = workspaceRoot) {
  const diagnostics = []
  for (const [path, required] of Object.entries(compilerSettings)) {
    const file = join(root, path)
    const { config, error } = ts.readConfigFile(file, ts.sys.readFile)
    const parsed = ts.getParsedCommandLineOfConfigFile(file, {}, { ...ts.sys, readDirectory: () => [], onUnRecoverableConfigFileDiagnostic: () => {} })
    if (error || !parsed) { diagnostics.push(`${path}:1: cannot read TypeScript compiler options`); continue }
    const opts = { ...parsed.options, ...config.vueCompilerOptions }
    for (const s of required) if (opts[s] !== true) diagnostics.push(`${path}:1: ${s} must be enabled`)
    if (opts.strict === true && opts.strictNullChecks === false) diagnostics.push(`${path}:1: strictNullChecks must be enabled`)
  }
  const manifest = JSON.parse(readFileSync(join(root, web, 'package.json'), 'utf8'))
  for (const section of ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies']) {
    for (const [name, version] of Object.entries(manifest[section] ?? {})) {
      if (webForbidden.includes(name) || webForbidden.includes(version.match(/^npm:(.+)@[^@]+$/)?.[1])) diagnostics.push(`${web}/package.json:1: ${section} must not include ${name}`)
    }
  }
  for (const [dir, forbidden] of Object.entries(boundaries)) {
    for (const path of sourceFiles(root, dir)) {
      for (const [spec, line] of moduleImports(readFileSync(join(root, path), 'utf8'), path)) {
        const target = spec.startsWith('.') ? relative(root, resolve(root, dirname(path), spec)).replaceAll('\\', '/') : spec
        if (forbidden.some((b) => isWithin(target, b)) || Object.entries(packagePaths).some(([d, n]) => forbidden.includes(n) && isWithin(target, d))) {
          diagnostics.push(`${path}:${line}: ${dir} must not import ${spec}`)
        }
      }
    }
  }
  return diagnostics.sort()
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const diagnostics = checkWorkspace()
  if (diagnostics.length) { console.error(diagnostics.join('\n')); process.exitCode = 1 }
  else console.log('Surface architecture checks passed.')
}
