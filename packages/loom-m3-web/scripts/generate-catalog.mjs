import assert from 'node:assert/strict'
import { globSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const root = fileURLToPath(new URL('../', import.meta.url))
const read = path => readFileSync(join(root, path), 'utf8')
const registry = JSON.parse(read('../loom-m3-vue/registry.json'))
const families = registry.items.filter(item => item.type === 'registry:ui').map(item => item.name)
assert.equal(families.length, 40, 'Expected the 40 Loom M3 Vue component families')

const config = ts.readConfigFile(join(root, 'tsconfig.build.json'), ts.sys.readFile)
assert(!config.error, 'Could not read the Web build configuration')
const options = ts.parseJsonConfigFileContent(config.config, ts.sys, root).options
const files = globSync('src/components/*.ts', { cwd: root }).sort()
const index = join(root, 'src/index.ts')
const program = ts.createProgram([...files.map(path => join(root, path)), index], options)
const checker = program.getTypeChecker()
const publicExports = new Set(checker.getExportsOfModule(checker.getSymbolAtLocation(program.getSourceFile(index))).map(symbol => symbol.name))

function visit(node, callback) {
  callback(node)
  ts.forEachChild(node, child => visit(child, callback))
}

function declaration(node) {
  let symbol = checker.getSymbolAtLocation(node)
  if (symbol?.flags & ts.SymbolFlags.Alias) symbol = checker.getAliasedSymbol(symbol)
  return symbol?.valueDeclaration ?? symbol?.declarations?.[0]
}

function strings(node, seen = new Set()) {
  if (!node || seen.has(node)) return []
  seen = new Set(seen).add(node)
  if (ts.isStringLiteralLike(node)) return [node.text]
  if (ts.isArrayLiteralExpression(node)) return node.elements.flatMap(element => strings(element, seen))
  if (ts.isSpreadElement(node)) return strings(node.expression, seen)
  const resolved = declaration(node)
  if (resolved?.initializer) return strings(resolved.initializer, seen)
  const type = checker.getTypeAtLocation(node)
  const values = type.isUnion() ? type.types : [type]
  return values.filter(value => value.isStringLiteral()).map(value => value.value)
}

function classChain(node) {
  if (!node || !ts.isClassDeclaration(node)) return []
  const base = node.heritageClauses?.find(clause => clause.token === ts.SyntaxKind.ExtendsKeyword)?.types[0]
  return [node, ...classChain(base && declaration(base.expression))]
}

function attributeName(property) {
  if (property === 'ariaLabelledBy') return 'aria-labelledby'
  return property.replace(/^aria([A-Z])/, (_, letter) => 'aria-' + letter.toLowerCase()).replace(
    /[A-Z]/g, letter => '-' + letter.toLowerCase(),
  )
}

function describeAttributes(node, chain) {
  const symbol = checker.getSymbolAtLocation(node.name)
  const staticType = checker.getTypeOfSymbolAtLocation(symbol, node)
  const instanceType = checker.getDeclaredTypeOfSymbol(symbol)
  const observed = checker.getPropertyOfType(staticType, 'observedAttributes')
  const attributes = new Map(strings(observed?.valueDeclaration?.initializer).map(name => [name, { name, type: 'string' }]))
  for (const property of checker.getPropertiesOfType(instanceType)) {
    if (property.name.startsWith('#')) continue
    const accessors = (property.declarations ?? []).filter(member =>
      (ts.isGetAccessorDeclaration(member) || ts.isSetAccessorDeclaration(member)) &&
      !ts.isPrivateIdentifier(member.name) &&
      chain.includes(member.parent) && !(ts.getCombinedModifierFlags(member) & (ts.ModifierFlags.Protected | ts.ModifierFlags.Private)),
    )
    if (!accessors.length) continue
    const name = attributeName(property.name)
    const setter = accessors.find(ts.isSetAccessorDeclaration)
    if (!attributes.has(name) && accessors.every(member => member.parent.name?.text === 'LoomElement')) continue
    const getter = accessors.find(ts.isGetAccessorDeclaration)
    const writeType = setter && checker.getTypeAtLocation(setter.parameters[0])
    const type = writeType && (!getter || writeType !== checker.getTypeAtLocation(getter)) ? writeType :
      checker.getTypeOfSymbolAtLocation(property, node)
    const value = {
      property: property.name,
      type: checker.typeToString(type, node, ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.InTypeAlias),
      readonly: !setter,
    }
    if (attributes.has(name)) attributes.set(name, { name, ...value })
    else if (accessors.some(member => member.parent === node)) attributes.set(name, value)
  }
  return [...attributes.values()]
}

function inspectParts(chain, tag) {
  const slots = new Set()
  const events = new Set()
  const markers = new Set()
  const visitedHelpers = new Set()
  const name = tag.slice('loom-'.length)
  const helperSlots = { slotPart: 2, optionalPart: 2, sdkPart: 2, setupAction: 0, setupSurface: 0, setupLabel: 2, NativeAction: 2 }
  const scan = node => visit(node, member => {
    if (ts.isPropertyAccessExpression(member) && member.name.text === 'default' && member.expression.getText().endsWith('slots')) {
      slots.add('default')
    }
    if (ts.isPropertyAssignment(member) && member.name.getText().replace(/['"]/g, '') === 'data-slot') {
      for (const slot of strings(member.initializer)) markers.add(slot)
    }
    if (ts.isBinaryExpression(member) && member.operatorToken.kind === ts.SyntaxKind.EqualsToken &&
      member.left.getText().endsWith('.dataset.slot')) {
      for (const slot of strings(member.right)) markers.add(slot)
    }
    if (ts.isPropertyDeclaration(member) && /Slot$/.test(member.name.getText())) {
      for (const slot of strings(member.initializer)) markers.add(slot)
    }
    if (ts.isGetAccessorDeclaration(member) && /Slot$/.test(member.name.getText())) {
      for (const statement of member.body?.statements ?? []) {
        if (ts.isReturnStatement(statement)) for (const slot of strings(statement.expression)) markers.add(slot)
      }
    }
    if (!ts.isCallExpression(member) && !ts.isNewExpression(member)) return
    const { expression, arguments: args = [] } = member
    const method = ts.isPropertyAccessExpression(expression) ? expression.name.text : expression.getText()
    if ((method === 'get' || method === 'has') && ts.isPropertyAccessExpression(expression) && expression.expression.getText().endsWith('.named')) {
      for (const slot of strings(args[0])) slots.add(slot)
    }
    if (method === 'dispatch' || method === 'CustomEvent') {
      for (const event of strings(args[method === 'dispatch' ? 1 : 0])) events.add(event)
    }
    if (Object.hasOwn(helperSlots, method)) {
      for (const slot of strings(args[helperSlots[method]])) markers.add(slot)
    }
    if (method === 'setAttribute' && strings(args[0]).includes('data-slot')) {
      for (const slot of strings(args[1])) markers.add(slot)
    }
    if (ts.isIdentifier(expression) && args.some(arg => ['this', 'slots'].includes(arg.getText()))) {
      const helper = declaration(expression)
      if (helper && ts.isFunctionDeclaration(helper) && helper.getSourceFile().fileName.startsWith(join(root, 'src', 'internal')) &&
        !visitedHelpers.has(helper)) {
        visitedHelpers.add(helper)
        scan(helper)
      }
    }
  })
  for (const part of chain) if (part.name?.text !== 'LoomElement') scan(part)
  if (chain.some(part => ['LoomSdkPart', 'LoomModalSection'].includes(part.name?.text))) markers.add(name)
  const aliases = { 'date-range-picker': 'date-picker' }
  const roots = [...markers].filter(slot => slot === (aliases[name] ?? name) || slot === name + '-field')
  return { slots: [...slots].sort(), events: [...events].sort(), roots }
}

const groups = new Map(families.map(item => [item, []]))
const tags = new Set()

for (const path of files) {
  const source = program.getSourceFile(join(root, path))
  visit(source, node => {
    if (!ts.isCallExpression(node) || node.expression.getText() !== 'defineElement') return
    const [tagNode, classNode] = node.arguments
    const [tag] = strings(tagNode)
    assert(tag?.startsWith('loom-'), `Expected a Loom tag in ${path}`)
    assert(!tags.has(tag), `Duplicate tag ${tag}`)
    tags.add(tag)
    const component = declaration(classNode)
    assert(component && ts.isClassDeclaration(component) && /^Loom.*Element$/.test(component.name?.text), `Missing class for ${tag}`)
    const name = component.name.text
    assert(publicExports.has(name), `${name} is missing from the package entry`)
    const family = basename(path, '.ts')
    assert(groups.has(family), `Missing Vue component family for ${path}`)
    const chain = classChain(component)
    const attributes = describeAttributes(component, chain)
    const props = attributes.map(({ name, property, type }) => `${name ?? property}: ${type}`)
    groups.get(family).push({ name, tag, path: relative(root, component.getSourceFile().fileName), attributes, props, ...inspectParts(chain, tag) })
  })
}

const reference = [...groups].map(([item, components]) => {
  assert(components.length, `Missing Web Components for ${item}`)
  components.sort((a, b) => a.tag < b.tag ? -1 : a.tag > b.tag ? 1 : 0)
  return { item, components }
})

function codeList(values) {
  return values.map(value => `\`${value.replaceAll('|', '\\|').replace(/\s+/g, ' ')}\``).join(', ') || 'None'
}

const rows = reference.flatMap(({ item, components }) => components.map(({ name, tag, path, props, events, slots, roots }) =>
  `| \`${item}\` | \`<${tag}>\` | [${name}](${path}) | ${codeList(props)} | ${codeList(events)} | ${codeList(slots)} | ${codeList(roots)} |`,
))
const output = [
  '# Loom M3 Web catalog',
  '',
  'Generated by `node scripts/generate-catalog.mjs`.',
  '',
  '| Family | Tag | Class | Attributes and properties | Events | Slots | Root data-slot |',
  '| --- | --- | --- | --- | --- | --- | --- |',
  ...rows,
  '',
].join('\n')

if (process.argv.includes('--json')) {
  process.stdout.write(JSON.stringify(reference))
} else if (process.argv.includes('--check')) {
  let current
  try {
    current = read('CATALOG.md')
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
  if (current !== output) {
    process.stderr.write('CATALOG.md is out of date. Run pnpm catalog:generate.\n')
    process.exitCode = 1
  }
} else {
  writeFileSync(join(root, 'CATALOG.md'), output)
}
