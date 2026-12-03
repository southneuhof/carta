import type { AstroComponentFactory } from 'astro/runtime/server/index.js'
import { parse, type SFCTemplateBlock } from 'vue/compiler-sfc'
import manifest from '../../../../packages/loom-m3-vue/registry.json'
import astroCatalog from '../../.generated/catalog-astro.json'
import reactCatalog from '../../.generated/catalog-react.json'
import vueCatalog from '../../.generated/catalog-vue.json'
import webCatalog from '../../.generated/catalog-web.json'
import AstroPreview from '../components/AstroPreview.astro'
import ReactPreview from '../components/ReactPreview.astro'
import VuePreview from '../components/VuePreview.astro'
import WebPreview from '../components/WebPreview.astro'
import { frameworkMetadata, type FrameworkId } from './frameworks'

const items = new Map(manifest.items.map(item => [item.name, item]))
const registryPrefix = '@loom-m3/'
const barrels = new Map(manifest.items.flatMap(item => item.files
  .filter(file => file.path.endsWith('/index.ts'))
  .map(file => [file.path, { item: item.name, target: file.target }] as const)))
const vueDemos = import.meta.glob<string>('../../../loom-m3-workbench/src/demos/*.vue', { query: '?raw', import: 'default', eager: true })
const reactDemos = import.meta.glob<string>('../../../loom-m3-react-workbench/src/demos/*.tsx', { query: '?raw', import: 'default', eager: true })
const astroDemos = import.meta.glob<string>('../demos/astro/*.astro', { query: '?raw', import: 'default', eager: true })
const webDemos = import.meta.glob<string>('../demos/web/*.astro', { query: '?raw', import: 'default', eager: true })

type VueComponent = (typeof vueCatalog)[number]['components'][number]
type ReactComponent = (typeof reactCatalog)[number]['components'][number]
type AstroComponent = (typeof astroCatalog)[number]['components'][number]
type WebComponent = (typeof webCatalog)[number]['components'][number]
type ApiComponent = VueComponent | ReactComponent | AstroComponent | WebComponent

export type ComponentImplementation = {
  id: FrameworkId
  install: { command: string; setup: string; registryCommand?: string; usage?: { code: string; language: string } }
  source: { code: string; language: string }
  api: ApiComponent[]
  Preview: AstroComponentFactory
}

export function componentProps(component: Exclude<ApiComponent, WebComponent>) {
  return component.props.map(prop => {
    if (typeof prop !== 'string') return prop
    const separator = prop.indexOf(': ')
    if (separator < 0) throw new Error('Missing API prop type for ' + prop)
    const name = prop.slice(0, separator)
    const optional = name.endsWith('?')
    return { name: optional ? name.slice(0, -1) : name, type: prop.slice(separator + 2), optional }
  })
}

function vueExampleOrder(source: string) {
  const { descriptor } = parse(source)
  const order = new Map<string, number>()

  function visit(nodes: NonNullable<SFCTemplateBlock['ast']>['children']) {
    for (const node of nodes) {
      if (!('tag' in node)) continue
      const name = node.tag.replaceAll('-', '').toLowerCase()
      if (!order.has(name)) order.set(name, order.size)
      visit(node.children)
    }
  }

  visit(descriptor.template?.ast?.children ?? [])
  return order
}

export function referenceHeadings(id: FrameworkId) {
  return [
    { depth: 2, slug: id + '-installation', text: 'Installation' },
    { depth: 2, slug: id + '-api', text: 'API reference' },
  ] as const
}

function registryDependencies(item: string, found = new Set<string>()) {
  if (found.has(item)) return found
  found.add(item)
  for (const dependency of items.get(item)?.registryDependencies ?? []) {
    if (dependency.startsWith(registryPrefix)) registryDependencies(dependency.slice(registryPrefix.length), found)
  }
  return found
}

function vueExample(name: string, source: string) {
  const dependencies = registryDependencies(name)
  const installItems = new Set([name])
  const code = source.replace(/@southneuhof\/loom-m3-vue\/(components\/[^/'"\n]+)(?:\/index)?(?=['"])/gu, (importPath, componentPath: string) => {
    const entry = barrels.get(`src/${componentPath}/index.ts`)
    if (!entry) throw new Error(`Registry entry missing for ${importPath} in ${name}`)
    if (!dependencies.has(entry.item)) installItems.add(entry.item)
    return entry.target.replace(/^src\//u, '@/').replace(/\/index\.ts$/u, '')
  })
  const command = `npx shadcn-vue@latest add ${Array.from(installItems, item => registryPrefix + item).join(' ')}`
  return { code, command }
}

const renderers = {
  vue: { catalog: vueCatalog, Preview: VuePreview, language: 'vue' },
  react: { catalog: reactCatalog, Preview: ReactPreview, language: 'tsx' },
  astro: { catalog: astroCatalog, Preview: AstroPreview, language: 'astro' },
  web: { catalog: webCatalog, Preview: WebPreview, language: 'html' },
}

export function componentImplementation(id: FrameworkId, name: string): ComponentImplementation {
  const { catalog, Preview, language } = renderers[id]
  const api: ApiComponent[] | undefined = catalog.find(entry => entry.item === name)?.components
  if (!api?.length) throw new Error(`Missing ${id} API reference for ${name}`)

  const { packageName, installationPath: setup, registry } = frameworkMetadata(id)
  if (id === 'vue') {
    const demo = vueDemos[`../../../loom-m3-workbench/src/demos/${name}.vue`]
    if (!demo) throw new Error(`Missing Vue workbench demo for ${name}`)
    const { code, command } = vueExample(name, demo)
    const order = vueExampleOrder(demo)
    const position = (part: string) => order.get(part.toLowerCase()) ?? order.size
    return {
      id, Preview, install: { command, setup }, source: { code, language },
      api: api.toSorted((first, second) => position(first.name) - position(second.name)),
    }
  }

  const command = `npm install ${packageName} @southneuhof/loom-m3-core`
  const registryCommand = `npx ${registry.cli}@latest add ${registry.namespace}/${name}`
  if (id === 'web') {
    const demo = webDemos[`../demos/web/${name}.astro`]
    if (!demo) throw new Error(`Missing Web Components demo for ${name}`)
    const site = import.meta.env.SITE
    const code = demo
      .replace('<script>', '<script type="module">')
      .replace("  import { mountDemo } from '../../lib/mount-web-demo'\n", '')
      .replace(/mountDemo\(('[^']+'), demo =>/u, 'document.querySelectorAll($1).forEach(demo =>')
      .replace(/src="(\/media\/trails\/[^"]+)"/gu, (source, path: string) => site ? `src="${new URL(path, site)}"` : source)
    const usage = { code: `import '${packageName}/define'`, language: 'js' }
    return {
      id, Preview, api, install: { command, setup, usage, registryCommand },
      source: { code, language },
    }
  }

  const code = id === 'astro' ? astroDemos[`../demos/astro/${name}.astro`] : reactDemos[`../../../loom-m3-react-workbench/src/demos/${name}.tsx`]
  if (!code) throw new Error(`Missing ${id} demo for ${name}`)
  const importStatement = `import { ${api.map(component => component.name).join(', ')} } from '${packageName}'`
  const usage = { code: id === 'astro' ? `---\n${importStatement}\n---` : importStatement, language }
  return { id, Preview, api, install: { command, setup, usage, registryCommand }, source: { code, language } }
}
