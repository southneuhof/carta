import assert from 'node:assert/strict'
import { globSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'
import { parse } from 'vue/compiler-sfc'

const root = fileURLToPath(new URL('../', import.meta.url))
const read = (path) => readFileSync(join(root, path), 'utf8')
const { items } = JSON.parse(read('registry.json'))
const groups = items.filter((item) => item.type === 'registry:ui')
const files = globSync('src/components/**/*.vue', { cwd: root }).sort()
const sourceFiles = new Map()
const components = new Map()

function parseScript(text, filename = 'component.ts') {
  return ts.createSourceFile(filename, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)
}

function visitScript(node, visit) {
  visit(node)
  ts.forEachChild(node, (child) => visitScript(child, visit))
}

for (const path of files) {
  const { descriptor, errors } = parse(read(path), { filename: path })
  assert(!errors.length, `${path}: ${errors.join('\n')}`)
  const script = descriptor.script?.content ?? ''
  const setup = parseScript(descriptor.scriptSetup?.content ?? '')
  const imports = setup.statements.filter(ts.isImportDeclaration)
  const body = setup.statements.filter((statement) => !ts.isImportDeclaration(statement))
  const macros = { defineProps: '{}', defineSlots: '{}', defineEmits: '{}' }
  const models = new Map()

  visitScript(setup, (node) => {
    if (!ts.isCallExpression(node) || !ts.isIdentifier(node.expression)) return
    const macro = node.expression.text
    if (Object.hasOwn(macros, macro)) {
      assert(node.typeArguments?.length, `${path}: ${macro} requires a type declaration`)
      macros[macro] = node.typeArguments[0].getText()
    }
    if (macro === 'defineModel') {
      const first = node.arguments[0]
      const named = first && ts.isStringLiteral(first)
      const name = named ? first.text : 'modelValue'
      const options = named ? node.arguments[1] : first
      const required = options && ts.isObjectLiteralExpression(options) && options.properties.some(
        (prop) => ts.isPropertyAssignment(prop) && prop.name.getText() === 'required'
          && prop.initializer.kind === ts.SyntaxKind.TrueKeyword,
      )
      assert(node.typeArguments?.length, `${path}: defineModel requires a type declaration`)
      models.set(name, { type: node.typeArguments[0].getText(), optional: !required })
    }
  })

  const generic = descriptor.scriptSetup?.attrs.generic
  const virtualPath = join(root, `${path}.ts`)
  sourceFiles.set(virtualPath, [
    script,
    ...imports.map((statement) => statement.getText()),
    `function catalogSetup${generic ? `<${generic}>` : ''}() {`,
    ...body.map((statement) => statement.getText()),
    `type CatalogProps = ${macros.defineProps}`,
    `type CatalogSlots = ${macros.defineSlots}`,
    `type CatalogEmits = ${macros.defineEmits}`,
    '}',
  ].join('\n'))
  components.set(path, { virtualPath, models, template: descriptor.template?.ast.children ?? [] })
}

const barrels = groups.flatMap((group) => group.files.filter(({ path }) => path.endsWith('/index.ts')))
const options = {
  target: ts.ScriptTarget.ESNext,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  strict: true,
  exactOptionalPropertyTypes: true,
  types: [],
}
const host = ts.createCompilerHost(options)
const getSourceFile = host.getSourceFile
host.getSourceFile = (path, version, ...args) => {
  const source = sourceFiles.get(path)
  return source === undefined ? getSourceFile(path, version, ...args) : parseScript(source, path)
}
const program = ts.createProgram([
  ...sourceFiles.keys(),
  ...barrels.map(({ path }) => join(root, path)),
], options, host)
const checker = program.getTypeChecker()

function properties(type) {
  assert(!(type.flags & ts.TypeFlags.Any), 'Could not resolve a catalog type')
  return checker.getPropertiesOfType(type)
}

function modelName(name) {
  return name === 'modelValue' ? 'v-model' : `v-model:${name}`
}

function formatType(type, optional) {
  const display = (value) => checker.typeToString(value, undefined, ts.TypeFormatFlags.NoTruncation)
  if (!type.isUnion()) return display(type)
  const values = type.types.filter((value) => !(optional && value.flags & ts.TypeFlags.Undefined))
  if (values.every((value) => value.isLiteral())) return values.map(display).join(' | ')
  return optional ? display(type).replace(/ \| undefined$/, '') : display(type)
}

function describeProps(type, models, updates) {
  const props = properties(type).map((symbol) => {
    const optional = Boolean(symbol.flags & ts.SymbolFlags.Optional)
    return {
      name: symbol.getName(),
      type: formatType(checker.getTypeOfSymbol(symbol), optional),
      optional,
    }
  })
  const labels = []
  for (const { name, ...prop } of props) {
    if (updates.has(name) && !models.has(name)) models.set(name, prop)
  }
  for (const [name, prop] of models) {
    labels.push(`${modelName(name)}${prop.optional ? '?' : ''}: ${prop.type}`)
  }
  for (const prop of props) {
    if (!models.has(prop.name)) labels.push(`${prop.name}${prop.optional ? '?' : ''}: ${prop.type}`)
  }
  return labels
}

function binding(node, name) {
  return node.props.find((prop) => prop.name === 'bind' && prop.arg?.content === name)?.exp?.content
}

function attribute(node, name) {
  return node.props.find((prop) => prop.name === name && !prop.arg)?.value?.content
}

function parseExpression(expression) {
  const [statement] = parseScript(`const value = (${expression})`).statements
  return statement.declarationList.declarations[0].initializer.expression
}

function alternatives(node) {
  return ts.isConditionalExpression(node)
    ? [...alternatives(node.whenTrue), ...alternatives(node.whenFalse)]
    : [node]
}

function slotNames(nodes) {
  return nodes.flatMap((node) => {
    if (!node.tag) return []
    if (node.tag !== 'slot') return slotNames(node.children)
    const name = binding(node, 'name')
    if (!name) return [attribute(node, 'name') ?? 'default']
    return alternatives(parseExpression(name)).filter(ts.isStringLiteral).map((literal) => literal.text)
  })
}

function rootSlots(nodes) {
  return nodes.flatMap((node) => {
    if (!node.tag) return []
    const marker = attribute(node, 'data-slot')
    if (marker) return [marker]
    if (node.tag === 'component') {
      const spread = node.props.find((prop) => prop.name === 'bind' && !prop.arg)?.exp?.content
      if (spread) {
        const markers = alternatives(parseExpression(spread)).filter(ts.isObjectLiteralExpression)
          .flatMap((object) => object.properties.filter(ts.isPropertyAssignment))
          .filter((prop) => prop.name.text === 'data-slot' && ts.isStringLiteral(prop.initializer))
          .map((prop) => prop.initializer.text)
        if (markers.length) return [...markers, ...rootSlots(node.children).slice(0, 1)]
      }
    }
    if (node.tag === 'template' || /^[A-Z]/.test(node.tag) || attribute(node, 'class')?.split(/\s+/).includes('contents')) {
      return rootSlots(node.children)
    }
    return []
  })
}

function describeComponent(path) {
  const { virtualPath, models, template } = components.get(path)
  const source = program.getSourceFile(virtualPath)
  const setup = source.statements.at(-1)
  const types = new Map(setup.body.statements.filter(ts.isTypeAliasDeclaration).map(
    (alias) => [alias.name.text, checker.getTypeFromTypeNode(alias.type)],
  ))
  const updates = new Set(properties(types.get('CatalogEmits'))
    .map((symbol) => symbol.getName()).filter((name) => name.startsWith('update:')).map((name) => name.slice(7)))
  return {
    props: describeProps(types.get('CatalogProps'), models, updates),
    slots: [...properties(types.get('CatalogSlots')).map((symbol) => symbol.getName()), ...slotNames(template)],
    roots: rootSlots(template),
  }
}

function reexports(path) {
  const source = program.getSourceFile(join(root, path))
  const exports = checker.getExportsOfModule(checker.getSymbolAtLocation(source))
  return source.statements.filter(ts.isExportDeclaration)
    .filter((statement) => statement.moduleSpecifier?.text === 'reka-ui' && !statement.isTypeOnly)
    .flatMap((statement) => statement.exportClause.elements.map(({ name }) => {
      const component = exports.find((symbol) => symbol.getName() === name.text)
      const props = exports.find((symbol) => symbol.getName() === `${name.text}Props`)
      const signature = checker.getTypeOfSymbol(component).getConstructSignatures()[0]
      const instance = signature.getReturnType()
      const publicProps = checker.getTypeOfPropertyOfType(instance, '$props')
      const slots = checker.getTypeOfPropertyOfType(instance, '$slots')
      const updates = new Set(properties(publicProps)
        .map((symbol) => symbol.getName()).filter((name) => name.startsWith('onUpdate:')).map((name) => name.slice(9)))
      return {
        name: name.text,
        path,
        props: describeProps(checker.getDeclaredTypeOfSymbol(checker.getAliasedSymbol(props)), new Map(), updates),
        slots: properties(slots).map((symbol) => symbol.getName()),
        roots: [],
      }
    }))
}

function codeList(values) {
  return [...new Set(values)].map((value) => `\`${value.replaceAll('|', '\\|').replace(/\s+/g, ' ')}\``).join(', ') || 'None'
}

const header = `# Loom M3 catalog

Generated by \`node scripts/generate-catalog.mjs\`.

## Registry installation

Add this entry to \`components.json\`. Replace \`https://example.com/r\` with the URL of the hosted registry.

\`\`\`json
{
  "registries": {
    "@loom-m3": "https://example.com/r/{name}.json"
  }
}
\`\`\`

Run \`npx shadcn-vue@latest add @loom-m3/<item>\`. Replace \`<item>\` with the registry item name.

Import \`tailwindcss\` and \`./styles/theme.css\` in \`src/main.css\`.

## Token stylesheets

| Stylesheet | Use |
| --- | --- |
| [theme.css](src/styles/theme.css) | Load the default palettes, tokens, and utilities. |
| [semantic-extension.css](src/styles/semantic-extension.css) | Add info, success, and warning color roles. This file is available from the npm package. |
| [tokens.css](src/styles/tokens.css) | Map Material 3 color roles to Tailwind utilities. |
| [default-light.css](src/styles/palettes/default-light.css) | Set the default light palette. |
| [default-dark.css](src/styles/palettes/default-dark.css) | Set the dark palette. |
| [default-light-hc.css](src/styles/palettes/default-light-hc.css) | Set the high-contrast light palette. |
| [default-dark-hc.css](src/styles/palettes/default-dark-hc.css) | Set the high-contrast dark palette. |
| [motion.css](src/styles/motion.css) | Set motion durations and easing curves. |
| [shape.css](src/styles/shape.css) | Set the corner radii. |
| [typography.css](src/styles/typography.css) | Set the typefaces and type scale. |
| [elevation.css](src/styles/elevation.css) | Set the elevation shadows. |
| [state-layer.css](src/styles/state-layer.css) | Apply state layers, focus rings, and touch target utilities. |

## Components

A question mark marks an optional model or prop. A source link to \`index.ts\` identifies a direct Reka UI export.

| Registry item | Component | Models and props | Slots | Root data-slot | Source |
| --- | --- | --- | --- | --- | --- |
`

const documented = new Set()
const reference = groups.map((group) => {
  const entries = group.files.flatMap(({ path }) => {
    if (path.endsWith('/index.ts')) return reexports(path)
    if (!path.endsWith('.vue')) return []
    documented.add(path)
    return [{ name: basename(path, '.vue'), path, ...describeComponent(path) }]
  })
  assert(entries.length, `${group.name} has no components`)
  return { item: group.name, components: entries }
})
assert.deepEqual([...documented].sort(), files, 'The registry must cover every component')

const rows = reference.flatMap(({ item, components }) =>
  components.map(({ name, path, props, slots, roots }) =>
    `| \`@loom-m3/${item}\` | \`${name}\` | ${codeList(props)} | ${codeList(slots)} | ${codeList(roots)} | [${basename(path)}](${path}) |`,
  ),
)
const output = header + rows.join('\n') + '\n'
if (process.argv.includes('--json')) {
  const api = reference.map(({ item, components }, index) => {
    const exports = groups[index].files
      .filter(({ path }) => path.endsWith('/index.ts'))
      .flatMap(({ path }) => {
        const source = program.getSourceFile(join(root, path))
        return checker.getExportsOfModule(checker.getSymbolAtLocation(source)).map(symbol => symbol.getName())
      })
    return { item, components: components.filter(({ name }) => exports.includes(name)) }
  })
  process.stdout.write(JSON.stringify(api))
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
