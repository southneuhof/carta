import assert from 'node:assert/strict'
import { globSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { basename, dirname, join, resolve } from 'node:path'
import ts from 'typescript'
import { describeProps, expressionStrings, groupComponents, packageRoot, slug, stringBindings, virtualProgram } from './catalog-source.mjs'

const requireAstro = createRequire(import.meta.resolve('astro/package.json'))
const { parse } = requireAstro('@astrojs/compiler')
const root = packageRoot('astro')

function describeTemplate(ast, script, file) {
  const slots = new Set()
  const markers = new Set()
  const outer = new Set()
  const bindings = stringBindings(script)
  const imports = new Map(script.statements.flatMap(statement => {
    if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) return []
    const path = statement.moduleSpecifier.text
    const name = statement.importClause?.name?.text
    return name && path.startsWith('.') && path.endsWith('.astro') ? [[name, resolve(dirname(file), path)]] : []
  }))
  const delegates = new Set()

  function values(attribute) {
    if (!attribute) return []
    if (attribute.kind === 'quoted') return [attribute.value]
    if (attribute.kind !== 'expression') return []
    return expressionStrings(attribute.value, bindings)
  }

  function scan(node, nested = false, delegated = false) {
    if (['frontmatter', 'script', 'style'].includes(node.type) || ['script', 'style'].includes(node.name)) return
    const attribute = name => node.attributes?.find(attribute => attribute.name === name)
    if (node.name === 'slot') {
      const name = attribute('name')
      for (const slot of name ? values(name) : ['default']) slots.add(slot)
    }
    const roots = values(attribute('data-slot'))
    for (const marker of roots) {
      markers.add(marker)
      if (!nested) outer.add(marker)
    }
    const target = imports.get(node.name)
    if (target && !nested && !delegated) delegates.add(target)
    for (const child of node.children ?? []) scan(child, nested || roots.length > 0, delegated || Boolean(target))
  }

  scan(ast)
  const marker = slug(basename(file, '.astro'))
  const own = [...markers].filter(slot => slot === marker || slot === marker + '-field')
  return { slots: [...slots], roots: own.length ? own : [...outer], delegates }
}

export async function extractAstroCatalog(vue) {
  const index = ts.createSourceFile('index.ts', readFileSync(join(root, 'index.ts'), 'utf8'), ts.ScriptTarget.Latest, true)
  const files = new Map()
  const templates = new Map()
  for (const path of globSync('components/**/*.astro', { cwd: root }).sort()) {
    const file = join(root, path)
    const { ast } = await parse(readFileSync(file, 'utf8'))
    const frontmatter = ast.children.find(node => node.type === 'frontmatter')?.value ?? ''
    const source = ts.createSourceFile(file + '.ts', frontmatter, ts.ScriptTarget.Latest, true)
    const hasProps = source.statements.some(node => (ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node)) && node.name.text === 'Props')
    files.set(file + '.ts', frontmatter + `\nexport default function CatalogComponent(props: ${hasProps ? 'Props' : '{}'}): never { throw new Error() }\n`)
    templates.set(file, describeTemplate(ast, source, file))
  }

  function rootsFor(file, seen = new Set()) {
    if (seen.has(file)) return []
    seen.add(file)
    const template = templates.get(file)
    if (!template) return []
    if (template.roots.length) return template.roots
    return [...new Set([...template.delegates].flatMap(target => rootsFor(target, seen)))]
  }

  const exported = index.statements.flatMap(statement => {
    if (!ts.isExportDeclaration(statement) || !statement.exportClause || !ts.isNamedExports(statement.exportClause)) return []
    const path = statement.moduleSpecifier?.text
    if (!path?.endsWith('.astro')) return []
    const file = join(root, path)
    const template = templates.get(file)
    assert(template, `Missing Astro component source for ${path}`)
    return statement.exportClause.elements.map(({ name }) => ({
      name: name.text, file: file + '.ts', slots: template.slots, roots: rootsFor(file),
    }))
  })

  const program = virtualProgram(files)
  const checker = program.getTypeChecker()
  return groupComponents(vue, exported.map(({ file, ...entry }) => {
    const source = program.getSourceFile(file)
    const component = source.statements.at(-1)
    assert(ts.isFunctionDeclaration(component), `Missing Astro component declaration in ${file}`)
    const [parameter] = component.parameters
    return { ...entry, props: describeProps(checker, checker.getTypeAtLocation(parameter), parameter, root) }
  }))
}
