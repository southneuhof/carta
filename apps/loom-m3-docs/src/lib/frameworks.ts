export const frameworks = ['web', 'vue', 'react', 'astro'] as const
export type FrameworkId = (typeof frameworks)[number]
export const defaultFramework: FrameworkId = 'web'

const frameworkDetails = {
  web: { label: 'Web', description: 'Use native custom elements in HTML.' },
  vue: { label: 'Vue', description: 'Add Vue components to your project with the Loom M3 registry.' },
  react: { label: 'React', description: 'Import Loom M3 components in your React project.' },
  astro: { label: 'Astro', description: 'Render Loom M3 components in your Astro pages.' },
} satisfies Record<FrameworkId, { label: string; description: string }>

export function isFramework(value: string | null | undefined): value is FrameworkId {
  return frameworks.some(framework => framework === value)
}

export function frameworkFromPath(pathname: string): FrameworkId {
  const prefix = pathname.split('/')[1]
  return isFramework(prefix) ? prefix : defaultFramework
}

export function hasFrameworkPrefix(pathname: string) {
  return isFramework(pathname.split('/')[1])
}

export function frameworkPath(framework: FrameworkId, suffix: string, { unprefixedWeb = false } = {}) {
  const path = '/' + suffix.replace(/^\/+|\/+$/g, '')
  const prefix = framework === defaultFramework && unprefixedWeb ? '' : '/' + framework
  return path === '/' ? prefix + '/' : prefix + path + '/'
}

export function frameworkMetadata(id: FrameworkId) {
  const registry = id === 'vue'
    ? { namespace: '@loom-m3', path: '/r/{name}.json', cli: 'shadcn-vue' }
    : { namespace: '@loom-m3-' + id, path: `/r/${id}/{name}.json`, cli: 'shadcn' }
  return {
    id,
    ...frameworkDetails[id],
    registry,
    packageName: '@southneuhof/loom-m3-' + id,
    componentPath: (name: string) => frameworkPath(id, '/components/' + name),
    installationPath: frameworkPath(id, '/installation/'),
    componentsIndexPath: frameworkPath(id, '/components/'),
  }
}

export function frameworkSuffix(pathname: string) {
  const path = hasFrameworkPrefix(pathname) ? pathname.replace(/^\/[^/]+/, '') : pathname
  const normalized = path.replace(/\/?$/, '/')
  return /^\/(?:installation|components(?:\/[^/]+)?)\/$/.test(normalized) ? normalized : undefined
}

export function switchFrameworkPath(currentPathname: string, targetFramework: FrameworkId) {
  const suffix = frameworkSuffix(currentPathname)
  return suffix ? frameworkPath(targetFramework, suffix) : currentPathname
}
