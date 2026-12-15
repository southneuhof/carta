import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const workspace = fileURLToPath(new URL('..', import.meta.url))
const ts = createRequire(new URL('../packages/loom/package.json', import.meta.url))('typescript')

export function packageExports(root) {
  const { name, exports } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
  const buildPath = join(root, 'tsconfig.build.json')
  const build = existsSync(buildPath) ? ts.getParsedCommandLineOfConfigFile(buildPath, {}, { ...ts.sys, readDirectory: () => [], onUnRecoverableConfigFileDiagnostic: () => {} }) : undefined
  const entries = Object.entries(exports).map(([subpath, target]) => {
    const published = resolve(root, typeof target === 'string' ? target : target.types ?? target.default)
    const file = build?.options.outDir && published.startsWith(`${build.options.outDir}/`)
      ? join(build.options.rootDir, relative(build.options.outDir, published).replace(/\.d\.ts$/, '.ts'))
      : published
    return { specifier: subpath === '.' ? name : name + subpath.slice(1), file }
  })
  const opts = { module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, types: [], noLib: true }
  const host = ts.createCompilerHost(opts)
  host.resolveModuleNames = (names, importer) => names.map((s) => (s.startsWith('.') ? ts.resolveModuleName(s, importer, opts, host).resolvedModule : undefined))
  const program = ts.createProgram(entries.map(({ file }) => file), opts, host)
  const checker = program.getTypeChecker()
  return entries.map(({ specifier, file }) => {
    const source = program.getSourceFile(file)
    const module = source && checker.getSymbolAtLocation(source)
    if (!module) throw new Error(`Cannot read exports for ${specifier} at ${file}.`)
    const symbols = checker.getExportsOfModule(module).map((symbol) => {
      const target = symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol
      const decl = target.declarations?.[0] ?? symbol.declarations?.[0]
      const origin = decl?.getSourceFile() ?? source
      const line = decl ? origin.getLineAndCharacterOfPosition(decl.getStart()).line + 1 : 1
      const type = symbol.declarations?.some(ts.isTypeOnlyExportDeclaration) || (target.flags & ts.SymbolFlags.Type && !(target.flags & ts.SymbolFlags.Value))
      const signature = decl && ts.isFunctionDeclaration(decl)
        ? origin.text.slice(decl.getStart(), decl.body?.getStart() ?? decl.end).trim()
        : decl && (ts.isInterfaceDeclaration(decl) || ts.isTypeAliasDeclaration(decl)) ? decl.getText() : undefined
      return { name: symbol.getName(), type: Boolean(type), path: relative(root, origin.fileName), line, signature }
    })
    return { specifier, path: relative(root, file).replaceAll('\\', '/'), symbols }
  })
}

export function buildFrameworkCatalogs(root = workspace) {
  return ['Loom', 'Sprindle'].map((title) => {
    const pkgRoot = join(root, 'packages', title.toLowerCase())
    const lines = [`# ${title} catalog`, '', 'Generated from the public package exports. Run `pnpm run catalog:generate` to update.', '']
    for (const { specifier, path, symbols } of packageExports(pkgRoot)) {
      const names = symbols.map(({ name }) => name).sort()
      lines.push(`## \`${specifier}\``, '', `[Source exports](${path})`, '')
      for (let i = 0; i < names.length; i += 6) lines.push(names.slice(i, i + 6).map((n) => `\`${n}\``).join(', ') + (i + 6 < names.length ? ',' : ''))
      lines.push('')
    }
    return { path: join(pkgRoot, 'CATALOG.md'), content: lines.join('\n') }
  })
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check')
  for (const { path, content } of buildFrameworkCatalogs()) {
    const label = relative(workspace, path)
    if (!check) { writeFileSync(path, content); console.log(`Wrote ${label}`) }
    else if (!existsSync(path) || readFileSync(path, 'utf8') !== content) {
      console.error(`Framework catalog is out of date: ${label}. Run pnpm run catalog:generate.`)
      process.exitCode = 1
    }
  }
  if (check && !process.exitCode) console.log('Framework catalogs are up to date.')
}
