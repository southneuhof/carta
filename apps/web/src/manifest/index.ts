import type { RemixIconName } from '@southneuhof/loom'
import type { RouteNamedMap } from 'vue-router/auto-routes'
import { permissionRoutes, roleRoutes, userRoutes } from '../framework/routeAccess'

type AppRouteName = keyof RouteNamedMap & string

export type NavigationIcon = RemixIconName
export type NavigationDirect<TName extends AppRouteName = AppRouteName> = {
  to: { [Name in TName]: { name: Name } }[TName]
  permission: string | null
  title: string
  icon: NavigationIcon
}
export type NavigationModule = {
  name: string
  title: string
  icon: NavigationIcon
  description: string
} & ({ kind: 'module'; pathPrefix?: string; routes: readonly NavigationDirect[] } | { kind: 'standalone'; routes: readonly [NavigationDirect] })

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

export type VisibleNavigationRoute = { name: string; to: NavigationDirect['to']; title: string; icon: NavigationIcon }
export type VisibleNavigationModule = Omit<(typeof navigation)[number], 'routes'> & { routes: VisibleNavigationRoute[] }

export function visibleNavigation(allows: (permission: string) => boolean): VisibleNavigationModule[] {
  return navigation.flatMap((module) => {
    const routes = module.routes.filter((entry) => entry.permission === null || allows(entry.permission)).map(({ to, title, icon }) => ({ name: to.name, to, title, icon }))
    return routes.length ? [{ ...module, routes }] : []
  })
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
      if ((path === entryPath || path.startsWith(`${entryPath}/`)) && (!match || entryPath.length > match.pathLength)) {
        match = { module, entry, pathLength: entryPath.length }
      }
    }
  }
  return match ? { module: match.module, entry: match.entry } : undefined
}
