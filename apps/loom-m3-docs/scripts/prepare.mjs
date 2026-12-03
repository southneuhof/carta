import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { mkdir, readdir, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { promisify } from 'node:util'
import ts from 'typescript'
import { cleanType, packageRoot, visit } from './catalog-source.mjs'
import { extractAstroCatalog } from './extract-astro-catalog.mjs'
import { extractReactCatalog } from './extract-react-catalog.mjs'
import { supplementVueCatalog } from './extract-vue-source.mjs'
import { sourceRegistries } from './source-registries.mjs'

const run = promisify(execFile)
const generated = new URL('../.generated/', import.meta.url)
const vueRoot = packageRoot('vue')
const registry = JSON.parse(readFileSync(join(vueRoot, 'registry.json'), 'utf8'))
const families = registry.items.filter(({ type }) => type === 'registry:ui').map(({ name }) => name).sort()
assert.equal(families.length, 40, 'Expected 40 Loom M3 component families')
const demos = {
  web: ['../src/demos/web/', '.astro'],
  vue: ['../../loom-m3-workbench/src/demos/', '.vue'],
  react: ['../../loom-m3-react-workbench/src/demos/', '.tsx'],
  astro: ['../src/demos/astro/', '.astro'],
}

await Promise.all(Object.entries(demos).map(async ([framework, [path, extension]]) => {
  const files = await readdir(new URL(path, import.meta.url), { withFileTypes: true })
  const demoFamilies = new Set(files
    .filter(file => file.isFile() && file.name.endsWith(extension))
    .map(file => file.name.slice(0, -extension.length)))
  const missing = families.filter(family => !demoFamilies.has(family))
  assert.equal(missing.length, 0, `Missing ${framework} demos: ${missing.join(', ')}`)
}))

async function packageCatalog(framework) {
  const { stdout } = await run(process.execPath, [join(packageRoot(framework), 'scripts/generate-catalog.mjs'), '--json'])
  return JSON.parse(stdout)
}

function webRoots(component) {
  if (component.roots.length) return component.roots
  const path = join(packageRoot('web'), component.path)
  const source = ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest, true)
  const roots = new Set()
  visit(source, node => {
    if (!ts.isCallExpression(node) || !ts.isPropertyAccessExpression(node.expression) || node.expression.name.text !== 'setupLabel') return
    const [_, field, control = field] = node.arguments
    if (!field || !ts.isStringLiteral(field) || field.text !== component.tag.slice('loom-'.length)) return
    roots.add(field.text + '-field')
    if (control && ts.isStringLiteral(control)) roots.add(control.text)
  })
  return [...roots]
}

const [vueSource, webSource] = await Promise.all([packageCatalog('vue'), packageCatalog('web')])
const vue = supplementVueCatalog(vueSource)
const web = webSource.map(({ item, components }) => ({
  item,
  components: components.map(({ props, attributes, ...component }) => ({
    ...component,
    roots: webRoots(component),
    props: props.map(cleanType),
    attributes: attributes.map(attribute => ({ ...attribute, type: cleanType(attribute.type) })),
  })),
}))

const catalogs = {
  vue,
  web,
  react: extractReactCatalog(vue),
  astro: await extractAstroCatalog(vue),
}

for (const [framework, catalog] of Object.entries(catalogs)) {
  assert.deepEqual(catalog.map(({ item }) => item).sort(), families, `Incomplete ${framework} family list`)
  for (const { item, components } of catalog) {
    assert(components.length, `Missing ${framework} components for ${item}`)
    assert.equal(new Set(components.map(({ name }) => name)).size, components.length, `Duplicate ${framework} components for ${item}`)
  }
}

await mkdir(generated, { recursive: true })
const outputs = Object.entries(catalogs).map(([framework, catalog]) => [`catalog-${framework}.json`, catalog])
outputs.push(['source-registries.json', await sourceRegistries(catalogs)])
await Promise.all(outputs.map(async ([name, content]) => {
  const temporary = new URL(`${name}.${process.pid}`, generated)
  await writeFile(temporary, JSON.stringify(content, null, 2) + '\n')
  await rename(temporary, new URL(name, generated))
}))
console.log(`Prepared ${families.length} component families for Web, Vue, React, and Astro.`)
