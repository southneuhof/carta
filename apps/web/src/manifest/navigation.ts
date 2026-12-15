import { userRoutes, roleRoutes, permissionRoutes } from '../framework/routeAccess'
import type { NavigationDirect, NavigationEntry, NavigationIcon, NavigationModule } from './contract'

function settingsLink<N extends NavigationDirect['to']>({ route, permission }: { route: N; permission: string }, title: string) {
  return { to: route, permission, title, icon: 'folder' } as const
}

export const navigation = [
  { kind: 'standalone', name: 'dashboard', title: 'Dashboard', icon: 'home', description: 'Dashboard', routes: [{ to: { name: 'dashboard' }, permission: null, title: 'Dashboard', icon: 'home' }] },
  {
    kind: 'module',
    name: 'settings',
    title: 'Settings',
    icon: 'settings',
    description: 'Settings',
    routes: [settingsLink(userRoutes.list.access, 'Users'), settingsLink(roleRoutes.list.access, 'Roles'), settingsLink(permissionRoutes.list.access, 'Permissions')],
  },
] as const satisfies readonly NavigationModule[]

export type VisibleNavigationRoute = { name: string; to: NavigationDirect['to']; title: string; icon: NavigationIcon; aliases?: readonly string[] }
export type VisibleNavigationEntry = { separator: true; name: string } | VisibleNavigationRoute
export type VisibleNavigationModule = Omit<(typeof navigation)[number], 'routes'> & { routes: VisibleNavigationEntry[] }

export function visibleNavigation(allows: (permission: string) => boolean): VisibleNavigationModule[] {
  return navigation.flatMap((module) => {
    const routes: VisibleNavigationEntry[] = []
    const entries: readonly NavigationEntry[] = module.routes
    for (const entry of entries) {
      if ('separator' in entry) {
        if (routes.length && !('separator' in routes.at(-1)!)) routes.push({ separator: true, name: entry.separator })
        continue
      }
      if (!('to' in entry)) continue
      const { permission, to, aliases } = entry
      if (permission !== null && !allows(permission)) continue
      routes.push({ name: to.name, to, title: entry.title, icon: entry.icon, ...(aliases ? { aliases } : {}) })
    }
    if (routes.at(-1) && 'separator' in routes.at(-1)!) routes.pop()
    return routes.length ? [{ ...module, routes }] : []
  })
}

function matchesNavigationPath(path: string, entryPath: string) {
  return path === entryPath || path.startsWith(`${entryPath}/`)
}

export function activeNavigationEntry(
  path: string,
  resolve: (to: VisibleNavigationRoute['to']) => { path: string },
  modules: readonly VisibleNavigationModule[]
): { module: VisibleNavigationModule; entry: VisibleNavigationRoute } | undefined {
  let match: { module: VisibleNavigationModule; entry: VisibleNavigationRoute; pathLength: number } | undefined
  for (const module of modules) {
    for (const entry of module.routes) {
      if ('separator' in entry) continue
      const entryPath = resolve(entry.to).path
      if (matchesNavigationPath(path, entryPath) && (!match || entryPath.length > match.pathLength)) {
        match = { module, entry, pathLength: entryPath.length }
      }
    }
  }
  return match ? { module: match.module, entry: match.entry } : undefined
}
