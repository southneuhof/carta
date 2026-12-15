import type { RouteLocationNormalizedLoaded, RouteLocationRaw, Router } from 'vue-router'
import { activeNavigationEntry, type VisibleNavigationModule } from '@/manifest'

export type BreadcrumbItem = { label: string; to?: RouteLocationRaw }

const titleCase = (value: string) =>
  value
    .split('-')
    .filter(Boolean)
    .map((part) => part[0]!.toUpperCase() + part.slice(1))
    .join(' ')

export function routeBreadcrumbs(route: RouteLocationNormalizedLoaded, router: Pick<Router, 'resolve'>, navigation: readonly VisibleNavigationModule[]): BreadcrumbItem[] {
  const routeName = String(route.name ?? '')
  const match = activeNavigationEntry(route.path, (to) => router.resolve(to), navigation)
  if (!match) return [{ label: titleCase(routeName || 'Page') }]

  const items: BreadcrumbItem[] = match.module.title !== match.entry.title ? [{ label: match.module.title }] : []
  const isEntrypoint = routeName === match.entry.name
  items.push({ label: match.entry.title, ...(isEntrypoint ? {} : { to: match.entry.to }) })
  if (isEntrypoint) return items

  const entryPath = router.resolve(match.entry.to).path
  const leafPath = route.matched.at(-1)?.path
  const params = new Set(Object.values(route.params).flat().map(String))
  const segments = leafPath?.startsWith(entryPath)
    ? leafPath
        .slice(entryPath.length)
        .split('/')
        .filter((segment) => Boolean(segment) && !segment.startsWith(':'))
    : (route.path.startsWith(entryPath) ? route.path.slice(entryPath.length) : '').split('/').filter((segment) => Boolean(segment) && !params.has(segment))
  for (const segment of segments) {
    const label = titleCase(segment)
    if (items.at(-1)?.label !== label) items.push({ label })
  }
  return items
}
