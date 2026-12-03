import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { extname, join, posix } from 'node:path'
import { createRequire } from 'node:module'
import ts from 'typescript'
import { packageRoot } from './catalog-source.mjs'

const requireAstro = createRequire(import.meta.resolve('astro/package.json'))
const { parse } = requireAstro('@astrojs/compiler')
const itemSchema = 'https://ui.shadcn.com/schema/registry-item.json'
const core = '@southneuhof/loom-m3-core'
const styles = `@layer ui-sdk, theme, base, components, utilities;\n@import "${core}/styles/core.css";\n`

function localPath(from, specifier, read) {
  const path = posix.join(posix.dirname(from), specifier)
  const stem = /\.m?js$/u.test(path) ? path.replace(/\.m?js$/u, '') : path
  assert(!path.startsWith('../'), `Source path escapes the package: ${path}`)
  const resolved = [path, stem + '.ts', stem + '.tsx', posix.join(path, 'index.ts')]
    .find(candidate => extname(candidate) && read(candidate) !== undefined)
  assert(resolved, `Cannot resolve ${specifier} in ${from}`)
  return resolved
}

async function imports(path, source) {
  const parts = []
  if (path.endsWith('.astro')) {
    const { ast } = await parse(source)
    const walk = node => {
      if (node.type === 'frontmatter') parts.push(node.value)
      if (node.type === 'element' && node.name === 'script') {
        if (node.attributes.some(attribute => attribute.name === 'is:inline')) return
        parts.push(node.children.map(child => child.value ?? '').join(''))
      }
      for (const child of node.children ?? []) walk(child)
    }
    walk(ast)
  } else {
    parts.push(source)
  }
  return parts.flatMap(part => ts.preProcessFile(part, true, true).importedFiles.map(item => item.fileName))
}

function componentSources(path, source) {
  const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true)
  return new Map(file.statements.flatMap(statement => {
    if (!ts.isExportDeclaration(statement) || !statement.exportClause ||
      !ts.isNamedExports(statement.exportClause) || !statement.moduleSpecifier) return []
    return statement.exportClause.elements.filter(item => !item.isTypeOnly).map(item => [
      item.name.text, { specifier: statement.moduleSpecifier.text, exportName: item.propertyName?.text ?? item.name.text },
    ])
  }))
}

function webRegistration(source) {
  const file = ts.createSourceFile('register.ts', source, ts.ScriptTarget.Latest, true)
  const specifiers = new Map(file.statements.flatMap(statement => {
    if (!ts.isImportDeclaration(statement)) return []
    const names = statement.importClause?.namedBindings
    assert(names && ts.isNamedImports(names), 'Expected named Web registrations')
    return names.elements.map(({ name }) => [name.text, statement.moduleSpecifier.text])
  }))
  const definition = file.statements.find(statement => ts.isFunctionDeclaration(statement) && statement.name?.text === 'defineAll')
  assert(definition?.body, 'Missing Loom M3 Web registrations')
  return definition.body.statements.flatMap(statement => {
    if (!ts.isExpressionStatement(statement)) return []
    const expression = ts.isVoidExpression(statement.expression) ? statement.expression.expression : statement.expression
    assert(ts.isCallExpression(expression) && ts.isIdentifier(expression.expression), 'Unexpected Web registration call')
    const name = expression.expression.text
    const path = specifiers.get(name)
    assert(path, `Missing Web registration import for ${name}`)
    return { path, name, step: statement.getText(file) }
  })
}

function itemFile(path, target, content) {
  return { path, type: 'registry:file', target, content }
}

async function sourceRegistry(framework, catalog) {
  const root = packageRoot(framework)
  const namespace = `loom-m3-${framework}`
  const { dependencies } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
  const sources = new Map()
  function read(path) {
    if (!sources.has(path)) {
      const location = join(root, path)
      sources.set(path, existsSync(location) ? readFileSync(location, 'utf8') : undefined)
    }
    return sources.get(path)
  }
  const entry = framework === 'astro' ? 'index.ts' : 'src/index.ts'
  const exports = framework === 'web' ? undefined : componentSources(entry, read(entry))
  const definitions = framework === 'web' ? webRegistration(read('src/register.ts')) : []
  const target = path => `~/src/components/${namespace}/${path.replace(/^src\//u, '')}`
  const seenImports = new Map()

  async function graph(roots) {
    const visited = new Set()
    const packages = new Set()
    for (const path of roots) {
      if (visited.has(path)) continue
      visited.add(path)
      const source = read(path)
      assert(source !== undefined, `Missing ${framework} registry source ${path}`)
      if (!seenImports.has(path)) seenImports.set(path, await imports(path, source))
      for (const specifier of seenImports.get(path)) {
        if (specifier.startsWith('.')) {
          roots.add(localPath(path, specifier, read))
          continue
        }
        const dependency = specifier.split('/').slice(0, specifier.startsWith('@') ? 2 : 1).join('/')
        if (Object.hasOwn(dependencies, dependency)) packages.add(dependency)
        if (specifier === `${core}/tailwind`) packages.add('tailwind-merge')
      }
    }
    return {
      files: [...visited].toSorted().map(path => itemFile(path, target(path), read(path))),
      dependencies: [...packages].toSorted().map(name => dependencies[name].startsWith('workspace:')
        ? name
        : `${name}@${dependencies[name]}`),
    }
  }

  const theme = {
    name: 'theme',
    type: 'registry:item',
    title: 'Loom M3 theme',
    dependencies: [core],
    files: [itemFile('styles.css', target('styles.css'), styles +
      (framework === 'web' ? read('src/styles.css') : ''))],
  }
  const items = [theme]
  for (const { item, components } of catalog) {
    const roots = new Set()
    const statements = []
    if (framework === 'web') {
      const paths = new Set(components.map(component => component.path))
      const registrations = definitions.filter(({ path }) => paths.has(localPath('src/register.ts', path, read)))
      assert(registrations.length, `Missing Web registration for ${item}`)
      for (const { name, path } of registrations) {
        roots.add(localPath('src/register.ts', path, read))
        statements.push(`import { ${name} } from '${path}'`)
      }
      statements.push('', ...registrations.map(({ step }) => step))
    } else {
      if (framework === 'react') statements.push("'use client'", '')
      for (const { name } of components) {
        const exported = exports.get(name)
        assert(exported, `Missing ${framework} export for ${name}`)
        roots.add(localPath(entry, exported.specifier, read))
        const symbol = name === exported.exportName ? name : `${exported.exportName} as ${name}`
        statements.push(`export { ${symbol} } from '${exported.specifier}'`)
      }
    }
    const source = await graph(roots)
    const path = `${item}.ts`
    items.push({
      name: item,
      type: 'registry:item',
      title: catalogTitle(item),
      registryDependencies: [`@${namespace}/theme`],
      dependencies: source.dependencies,
      files: [itemFile(path, target(path), statements.join('\n') + '\n'), ...source.files],
    })
  }
  items.push({
    name: 'all',
    type: 'registry:block',
    title: 'Loom M3 full catalog',
    registryDependencies: items.map(({ name }) => `@${namespace}/${name}`),
    files: [],
  })
  const manifest = {
    $schema: 'https://ui.shadcn.com/schema/registry.json',
    name: namespace,
    homepage: process.env.LOOM_M3_DOCS_URL ?? 'https://github.com/southneuhof/carta',
    items: items.map(item => ({
      ...item,
      files: item.files.map(({ path, target, type }) => ({ path, target, type })),
    })),
  }
  return {
    registry: manifest,
    ...Object.fromEntries(items.map(item => [item.name, { $schema: itemSchema, ...item }])),
  }
}

function catalogTitle(item) {
  return item.replace(/(^|-)(\w)/gu, (_, separator, letter) => (separator ? ' ' : '') + letter.toUpperCase())
}

export async function sourceRegistries(catalogs) {
  const entries = await Promise.all(['react', 'astro', 'web'].map(async framework => [
    framework, await sourceRegistry(framework, catalogs[framework]),
  ]))
  return Object.fromEntries(entries)
}
