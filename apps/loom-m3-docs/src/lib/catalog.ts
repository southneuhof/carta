import type { AstroComponentFactory } from 'astro/runtime/server/index.js'
import { parse, type SFCTemplateBlock } from 'vue/compiler-sfc'
import manifest from '../../../../packages/loom-m3-vue/registry.json'
import catalog from '../../.generated/catalog.json'
import VuePreview from '../components/VuePreview.astro'
import { componentPages, implementationCatalogs } from './component-index'

const items = new Map(manifest.items.map(item => [item.name, item]))
const registryPrefix = '@loom-m3/'
const barrels = new Map(manifest.items.flatMap(item => item.files
  .filter(file => file.path.endsWith('/index.ts'))
  .map(file => [file.path, { item: item.name, target: file.target }] as const)))
const demos = import.meta.glob<string>('../../../loom-m3-workbench/src/demos/*.vue', {
  query: '?raw', import: 'default', eager: true,
})

type ApiProp = { name: string; type: string; optional: boolean }

type ComponentImplementation = {
  id: string
  label: string
  install: { command: string; setup?: string }
  source: { code: string; language: string }
  api: { name: string; props: ApiProp[]; slots: string[]; dataSlots: string[] }[]
  Preview: AstroComponentFactory
}

type ImplementationId = (typeof implementationCatalogs)[number]['id']
type ImplementationDetails = Omit<ComponentImplementation, 'id' | 'label'>

function apiProp(signature: string): ApiProp {
  const separator = signature.indexOf(': ')
  if (separator < 0) throw new Error('Missing API prop type for ' + signature)
  const name = signature.slice(0, separator)
  const optional = name.endsWith('?')
  return { name: optional ? name.slice(0, -1) : name, type: signature.slice(separator + 2), optional }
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

export function referenceHeadings(id: string) {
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

const renderers: Record<ImplementationId, (name: string) => ImplementationDetails> = {
  'vue': (name) => {
    const reference = catalog.find(entry => entry.item === name)?.components
    if (!reference?.length) throw new Error(`Missing Vue API reference for ${name}`)

    const source = demos[`../../../loom-m3-workbench/src/demos/${name}.vue`]
    if (!source) throw new Error(`Missing Vue workbench demo for ${name}`)

    const order = vueExampleOrder(source)
    const position = (part: string) => order.get(part.toLowerCase()) ?? order.size
    const dependencies = registryDependencies(name)
    const installItems = new Set([name])
    const code = source.replace(/@southneuhof\/loom-m3-vue\/(components\/[^/'"\n]+)(?:\/index)?(?=['"])/gu, (importPath, componentPath: string) => {
      const entry = barrels.get(`src/${componentPath}/index.ts`)
      if (!entry) throw new Error(`Registry entry missing for ${importPath} in ${name}`)
      if (!dependencies.has(entry.item)) installItems.add(entry.item)
      return entry.target.replace(/^src\//u, '@/').replace(/\/index\.ts$/u, '')
    })

    return {
      install: {
        command: `npx shadcn-vue@latest add ${Array.from(installItems, item => registryPrefix + item).join(' ')}`,
        setup: '/installation/',
      },
      source: { code, language: 'vue' },
      api: reference
        .toSorted((first, second) => position(first.name) - position(second.name))
        .map(({ name, props, slots, roots }) => ({
          name,
          props: props.map(apiProp),
          slots: Array.from(new Set(slots)),
          dataSlots: Array.from(new Set(roots)),
        })),
      Preview: VuePreview,
    }
  },
}

export const components = componentPages.map(page => ({
  ...page,
  implementations: implementationCatalogs
    .filter(({ items }) => items.some(({ name }) => name === page.name))
    .map(({ id, label }) => ({ id, label, ...renderers[id](page.name) })),
}))

export type { ComponentImplementation }
