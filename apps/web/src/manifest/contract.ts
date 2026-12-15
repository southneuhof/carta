import type { AppRouteName } from '@/router/route-names'

export type NavigationIcon = 'home' | 'inbox' | 'folder' | 'settings'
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
} & ({ kind: 'module'; routes: readonly NavigationDirect[] } | { kind: 'standalone'; routes: readonly [NavigationDirect] })

export function defineNavigation<const TNavigation extends readonly NavigationModule[]>(navigation: TNavigation): TNavigation {
  return navigation
}
