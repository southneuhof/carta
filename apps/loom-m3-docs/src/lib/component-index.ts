import vueRegistry from '../../../../packages/loom-m3/registry.json'

export const implementationCatalogs = [
  {
    id: 'vue-reka',
    label: 'Vue + Reka UI',
    items: vueRegistry.items.filter(({ type }) => type === 'registry:ui'),
  },
] as const

const pages = new Map<string, { name: string; title: string; description: string }>()
for (const { items } of implementationCatalogs) {
  for (const { name, title, description } of items) {
    if (!pages.has(name)) pages.set(name, { name, title, description })
  }
}

export const componentPages = Array.from(pages.values()).sort((first, second) => first.title.localeCompare(second.title))
