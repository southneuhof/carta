import assert from 'node:assert/strict'
import { join } from 'node:path'
import ts from 'typescript'
import { describeProps, groupComponents, packageRoot, slug, stringBindings, stringValues, visit } from './catalog-source.mjs'

const root = packageRoot('react')
const entry = join(root, 'src/index.ts')

function reactRoots(component, checker, name, seen = new Set()) {
  if (seen.has(component)) return []
  seen.add(component)
  const bindings = stringBindings(component)
  const slots = new Set()
  const children = new Set()
  visit(component, node => {
    if (ts.isJsxAttribute(node) || ts.isPropertyAssignment(node)) {
      const attribute = ts.isStringLiteral(node.name) ? node.name.text : node.name.getText()
      if (attribute === 'data-slot' || attribute === 'slotName') {
        const value = node.initializer
        for (const marker of stringValues(value && ts.isJsxExpression(value) ? value.expression : value, bindings)) slots.add(marker)
      }
    }
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const symbol = checker.getSymbolAtLocation(node.tagName)
      if (!symbol) return
      if (node.tagName.getText() === 'ModalSurface') {
        const kind = node.attributes.properties.find(property => ts.isJsxAttribute(property) && property.name.getText() === 'kind')
        if (kind?.initializer && ts.isStringLiteral(kind.initializer)) slots.add(kind.initializer.text + '-content')
      }
      const declaration = (symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol).valueDeclaration
      if (declaration?.getSourceFile().fileName.startsWith(root) && ts.isFunctionDeclaration(declaration)) children.add(declaration)
    }
  })
  if (slots.has(name)) return [name]

  if (slots.size === 0 || [...slots].every(slot => !slot.startsWith(name + '-'))) {
    const delegated = [...children].flatMap(child => reactRoots(child, checker, name, seen))
    if (delegated.includes(name)) return [name]
    if (slots.size === 0 && children.size === 1) {
      const [child] = children
      const childName = slug(child.name.text).replace(/-control$/, '')
      if (childName !== name) return reactRoots(child, checker, childName, new Set([component]))
    }
  }
  return [...slots].filter(slot => slot === name + '-field')
}

export function extractReactCatalog(vue) {
  const config = ts.readConfigFile(join(root, 'tsconfig.json'), ts.sys.readFile)
  assert(!config.error, 'Could not read the React build configuration')
  const { options } = ts.parseJsonConfigFileContent(config.config, ts.sys, root)
  const program = ts.createProgram([entry], options)
  const checker = program.getTypeChecker()
  const index = program.getSourceFile(entry)
  const components = checker.getExportsOfModule(checker.getSymbolAtLocation(index)).flatMap(symbol => {
    if (!(symbol.flags & ts.SymbolFlags.Alias)) return []
    const declaration = checker.getAliasedSymbol(symbol).valueDeclaration
    if (!declaration || !ts.isFunctionDeclaration(declaration) || !declaration.getSourceFile().fileName.startsWith(join(root, 'src/components/'))) return []

    const name = symbol.getName()
    const parameter = declaration.parameters[0]
    return [{
      name,
      props: parameter ? describeProps(checker, checker.getTypeAtLocation(parameter), parameter, root, true) : [],
      roots: reactRoots(declaration, checker, slug(name)),
    }]
  })

  return groupComponents(vue, components)
}
