import { globSync, readFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import ts from 'typescript'
import { parse } from 'vue/compiler-sfc'
import { describeProps, expressionStrings, packageRoot, slug, stringBindings, virtualProgram, visit } from './catalog-source.mjs'

const root = packageRoot('vue')

function templateParts(nodes, source, path) {
  const bindings = stringBindings(source)
  const markers = new Set()
  const delegates = new Set()
  const imports = new Map(source.statements.flatMap(statement => {
    if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) return []
    const path = statement.moduleSpecifier.text
    const name = statement.importClause?.name?.text
    return name && path.startsWith('.') && path.endsWith('.vue') ? [[name, path]] : []
  }))
  visit(source, node => {
    if (ts.isPropertyAssignment(node) && ts.isStringLiteral(node.name) && node.name.text === 'data-slot'
      && ts.isStringLiteral(node.initializer)) markers.add(node.initializer.text)
  })
  function scan(nodes, delegated = false) {
    for (const node of nodes) {
      if (!node.tag) continue
      const path = imports.get(node.tag)
      if (path && !delegated) delegates.add(path)
      for (const prop of node.props) {
        if (node.tag === 'ModalSurface' && prop.name === 'kind' && prop.value) markers.add(prop.value.content + '-content')
        if (prop.name === 'data-slot' || prop.name === 'slot-name') {
          if (prop.value) markers.add(prop.value.content)
        }
        if (prop.name === 'bind' && prop.arg?.content === 'data-slot' && prop.exp?.content) {
          for (const marker of expressionStrings(prop.exp.content, bindings)) markers.add(marker)
        }
      }
      scan(node.children, delegated || Boolean(path))
    }
  }
  scan(nodes)
  const target = slug(basename(path, '.vue')).replace(/-control$/, '')
  const roots = [...markers].filter(marker => marker === target || marker === target + '-field')
  return { roots, delegates }
}

export function supplementVueCatalog(catalog) {
  const files = new Map()
  const sources = new Map()
  for (const path of globSync('src/**/*.vue', { cwd: root }).sort()) {
    const file = join(root, path) + '.ts'
    const { descriptor } = parse(readFileSync(join(root, path), 'utf8'))
    const setup = ts.createSourceFile(file, descriptor.scriptSetup?.content ?? '', ts.ScriptTarget.Latest, true)
    const imports = setup.statements.filter(ts.isImportDeclaration)
    const types = setup.statements.filter(node => ts.isTypeAliasDeclaration(node) || ts.isInterfaceDeclaration(node))
    const events = new Set()
    let props = '{}'
    visit(setup, node => {
      if (!ts.isCallExpression(node) || !ts.isIdentifier(node.expression)) return
      const type = node.typeArguments?.[0]
      if (!type) return
      if (node.expression.text === 'defineProps') props = type.getText()
      if (node.expression.text === 'defineEmits' && ts.isTypeLiteralNode(type)) {
        for (const member of type.members) {
          if (member.name && (ts.isIdentifier(member.name) || ts.isStringLiteral(member.name))) events.add(member.name.text)
        }
      }
    })
    const generic = descriptor.scriptSetup?.attrs.generic
    files.set(file, [
      descriptor.script?.content ?? '',
      ...imports.map(node => node.getText()),
      `function catalogProps${generic ? `<${generic}>` : ''}() {`,
      ...types.map(node => node.getText()),
      `type CatalogProps = ${props}`,
      '}',
    ].join('\n'))
    sources.set(join(root, path), { file, events, ...templateParts(descriptor.template?.ast?.children ?? [], setup, path) })
  }

  function rootsFor(file, seen = new Set()) {
    if (seen.has(file)) return []
    seen.add(file)
    const source = sources.get(file)
    if (!source) return []
    if (source.roots.length) return source.roots
    if (source.delegates.size !== 1) return []
    const [target] = source.delegates
    return rootsFor(resolve(dirname(file), target), seen)
  }

  const program = virtualProgram(files)
  const checker = program.getTypeChecker()
  return catalog.map(({ item, components }) => ({
    item,
    components: components.map(component => {
      const sourcePath = join(root, component.path)
      const { file, events } = sources.get(sourcePath)
      const fn = program.getSourceFile(file).statements.at(-1)
      const type = fn.body.statements.at(-1).type
      const documented = new Set(component.props.map(prop => prop.split(': ')[0].replace(/\?$/, '')))
      const props = describeProps(checker, checker.getTypeFromTypeNode(type), type, root)
        .filter(prop => !documented.has(prop.name) && !documented.has('v-model:' + prop.name)
          && !(prop.name === 'modelValue' && documented.has('v-model')))
        .map(({ name, type, optional }) => `${name}${optional ? '?' : ''}: ${type}`)
      const names = new Set(events)
      for (const prop of documented) {
        const model = /^v-model(?::(.+))?$/.exec(prop)
        if (model) names.add('update:' + (model[1] ?? 'modelValue'))
      }
      const roots = rootsFor(sourcePath)
      return { ...component, props: [...component.props, ...props], roots: roots.length ? roots : component.roots, events: [...names] }
    }),
  }))
}
