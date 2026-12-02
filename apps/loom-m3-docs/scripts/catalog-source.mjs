import assert from 'node:assert/strict'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

export function packageRoot(framework) {
  return fileURLToPath(new URL(`../../../packages/loom-m3-${framework}/`, import.meta.url))
}

export function visit(node, callback) {
  callback(node)
  ts.forEachChild(node, child => visit(child, callback))
}

export function slug(name) {
  return name.replace(/([a-z\d])([A-Z])/g, '$1-$2').toLowerCase()
}

export function groupComponents(vue, components) {
  const families = new Map(vue.map(({ item }) => [item, []]))
  const familyByName = new Map(vue.flatMap(({ item, components }) => components.map(({ name }) => [name, item])))
  const byLength = [...families.keys()].sort((a, b) => b.length - a.length)

  for (const component of components) {
    const name = slug(component.name)
    const family = familyByName.get(component.name) ?? byLength.find(item => name === item || name.startsWith(item + '-'))
    assert(family, `Missing component family for ${component.name}`)
    families.get(family).push(component)
  }

  const publicOrder = new Map(vue.flatMap(({ components }) => components).map(({ name }, index) => [name, index]))
  return [...families].map(([item, components]) => ({
    item,
    components: components.sort((a, b) => (publicOrder.get(a.name) ?? publicOrder.size) - (publicOrder.get(b.name) ?? publicOrder.size)
      || a.name.localeCompare(b.name, 'en')),
  }))
}

export function describeProps(checker, type, location, root, includeSdk = false) {
  assert(!(type.flags & ts.TypeFlags.Any), `Could not resolve props in ${location.getSourceFile().fileName}`)
  return checker.getPropertiesOfType(type).filter(property => property.declarations?.some(
    declaration => {
      const file = declaration.getSourceFile().fileName
      return file.startsWith(root) || (includeSdk && file.includes('/node_modules/@ui-sdk/'))
    },
  )).map(property => {
    const optional = Boolean(property.flags & ts.SymbolFlags.Optional)
    const type = checker.getTypeOfSymbolAtLocation(property, location)
    const print = value => checker.typeToString(value, location, ts.TypeFormatFlags.NoTruncation)
    const members = type.isUnion() ? type.types.filter(member => !(optional && member.flags & ts.TypeFlags.Undefined)) : []
    const display = members.length && members.every(member => member.isLiteral()) ? members.map(print).join(' | ') : print(type)
    return {
      name: property.getName(),
      type: cleanType(optional ? display.replace(/ \| undefined$/, '') : display),
      optional,
    }
  })
}

export function cleanType(type) {
  return type.replace(/import\(["']react["']\)\./g, '').replace(/import\(["']@southneuhof\/loom-m3-core(?:\/[^"']*)?["']\)\./g, '')
}

export function virtualProgram(files) {
  const options = {
    target: ts.ScriptTarget.ESNext,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    strict: true,
    exactOptionalPropertyTypes: true,
    types: [],
  }
  const host = ts.createCompilerHost(options)
  const read = host.getSourceFile
  host.getSourceFile = (file, version, ...args) => files.has(file)
    ? ts.createSourceFile(file, files.get(file), version, true)
    : read(file, version, ...args)
  host.resolveModuleNameLiterals = (names, containing, redirected, options) => names.map(({ text }) => {
    const virtual = resolve(dirname(containing), text) + '.ts'
    if (files.has(virtual)) return { resolvedModule: { resolvedFileName: virtual, extension: ts.Extension.Ts } }
    return ts.resolveModuleName(text, containing, options, host, undefined, redirected)
  })
  return ts.createProgram([...files.keys()], options, host)
}

export function expressionStrings(value, bindings) {
  const parsed = ts.createSourceFile('expression.ts', `const value = ${value}`, ts.ScriptTarget.Latest, true)
  const [statement] = parsed.statements
  return ts.isVariableStatement(statement) ? stringValues(statement.declarationList.declarations[0]?.initializer, bindings) : []
}

export function stringValues(node, bindings = new Map()) {
  if (!node) return []
  if (ts.isStringLiteralLike(node)) return [node.text]
  if (ts.isIdentifier(node)) return bindings.has(node.text) ? [...bindings.get(node.text)] : []
  if (ts.isConditionalExpression(node)) return [
    ...stringValues(node.whenTrue, bindings), ...stringValues(node.whenFalse, bindings),
  ]
  if (ts.isBinaryExpression(node) && [ts.SyntaxKind.QuestionQuestionToken, ts.SyntaxKind.BarBarToken].includes(node.operatorToken.kind)) {
    return [...stringValues(node.left, bindings), ...stringValues(node.right, bindings)]
  }
  return []
}

export function stringBindings(source) {
  const bindings = new Map()
  visit(source, node => {
    if ((!ts.isVariableDeclaration(node) && !ts.isBindingElement(node)) || !ts.isIdentifier(node.name)) return
    const values = stringValues(node.initializer, bindings)
    if (values.length) bindings.set(node.name.text, values)
  })
  return bindings
}
