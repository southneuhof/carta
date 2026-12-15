import { operationPermissions } from '../api/meta'
import { defineNavigation, type NavigationDirect, type NavigationIcon, type NavigationModule } from './contract'

export const navigation = defineNavigation([
  { kind: 'standalone', name: 'dashboard', title: 'Dashboard', icon: 'home', routes: [{ to: { name: 'dashboard' }, permission: null, title: 'Dashboard', icon: 'home' }] },
  {
    kind: 'module',
    name: 'settings',
    title: 'Settings',
    icon: 'settings',
    routes: [
      { to: { name: 'settings-users' }, permission: operationPermissions['GET /users/list'], title: 'Users', icon: 'folder' },
      { to: { name: 'settings-roles' }, permission: operationPermissions['GET /roles/list'], title: 'Roles', icon: 'folder' },
      { to: { name: 'settings-permissions' }, permission: operationPermissions['GET /permissions/list'], title: 'Permissions', icon: 'folder' },
    ],
  },
] as const satisfies readonly NavigationModule[])

export type VisibleNavigationRoute = { name: string; to: NavigationDirect['to']; title: string; icon: NavigationIcon }
export type VisibleNavigationModule = Omit<(typeof navigation)[number], 'routes'> & { routes: VisibleNavigationRoute[] }

export function visibleNavigation(allows: (permission: string) => boolean): VisibleNavigationModule[] {
  return navigation.flatMap((module) => {
    const routes = module.routes.filter((entry) => entry.permission === null || allows(entry.permission)).map((entry) => ({ name: entry.to.name, to: entry.to, title: entry.title, icon: entry.icon }))
    return routes.length ? [{ ...module, routes }] : []
  })
}

export function matchesNavigationPath(path: string, entryPath: string) {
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
      const entryPath = resolve(entry.to).path
      if (matchesNavigationPath(path, entryPath) && (!match || entryPath.length > match.pathLength)) {
        match = { module, entry, pathLength: entryPath.length }
      }
    }
  }
  return match ? { module: match.module, entry: match.entry } : undefined
}

export function activeNavigationModule(path: string, resolve: (to: VisibleNavigationRoute['to']) => { path: string }, allows: (permission: string) => boolean): string | undefined {
  return activeNavigationEntry(path, resolve, visibleNavigation(allows))?.module.name
}
