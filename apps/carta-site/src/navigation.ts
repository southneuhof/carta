const start = [
  { id: 'start', icon: 'M3 10.5 12 3l9 7.5V21H3zm6 10.5v-7h6v7' },
  { id: 'demos', icon: 'M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm5 17h4m-2-4v4' },
  { id: 'build-a-module', icon: 'm3 7 9-4 9 4v10l-9 4-9-4zm0 0 9 4 9-4m-9 4v10M7.5 5 16 9' },
]

const sections = [
  {
    title: 'Build with your agent',
    pages: ['guides/design-and-plan', 'guides/skills-and-prompts', 'guides/verify-and-review'],
  },
  {
    title: 'Technical docs',
    pages: ['how-carta-works', 'guides/configure-and-deploy', 'reference/commands'],
  },
]

const external = 'M5 19 18 6M6 6h12v12'
const pageTitles: Record<string, string> = {
  demos: 'Live demos',
}

export function docsNavigation(titles: Record<string, string>) {
  const allTitles = { ...pageTitles, ...titles }
  const page = (id: string) => {
    if (!allTitles[id]) throw new Error(`Missing guide: ${id}`)
    return { id, href: id === 'start' ? '/docs/' : `/docs/${id}/`, title: allTitles[id] }
  }
  const guides = start.map(({ id, icon }) => ({ ...page(id), icon }))
  const groups = sections.map(({ title, pages }) => ({ title, links: pages.map(page) }))
  const pages = [...guides, ...groups.flatMap(group => group.links)]
  const navigation = [
    ...guides,
    ...groups,
    { title: 'Loom M3', href: 'https://loom-m3.southneuhof.tech/', icon: external },
    { title: 'GitHub', href: 'https://github.com/southneuhof/carta', icon: external },
  ]
  return { navigation, pages }
}
