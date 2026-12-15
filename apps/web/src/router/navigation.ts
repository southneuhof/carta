import type { RouteLocationRaw, Router } from 'vue-router'
import { visibleNavigation } from '@/manifest'
import { allowsPermission } from '@/framework/identity'

export function getDefaultAuthenticatedRouteLocation(): RouteLocationRaw | null {
  for (const module of visibleNavigation(allowsPermission)) {
    for (const entry of module.routes) {
      if ('to' in entry) return entry.to
    }
  }
  return null
}

export function resolvePostLoginRoute(router: Router, redirect: string | null): RouteLocationRaw | null {
  if (redirect) {
    const resolved = router.resolve(redirect)
    if (resolved.matched.length && resolved.name !== 'auth-login' && resolved.path !== '/') {
      return redirect
    }
  }

  return getDefaultAuthenticatedRouteLocation()
}
