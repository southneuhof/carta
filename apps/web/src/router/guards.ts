import { loadIdentity } from '@/framework/identity'
import { loadSetupStatus } from '@/framework/setup'
import { savePostLoginRedirect } from '@/utils/post-login-redirect'
import { getDefaultAuthenticatedRouteLocation } from './navigation'
import { createResourceRouteAccess, type AccessAdapter, type ResourceRouteRequirement, type ResourceRuntime } from '@southneuhof/loom'
import type { NavigationGuard } from 'vue-router'

function allowsExtraordinaryRoute(meta: { permission?: string }, access: AccessAdapter): boolean {
  return !meta.permission || access.allows({ operation: 'detail', permission: meta.permission })
}

export function createResourceAccessGuard({ adapters: { access } }: ResourceRuntime, resources: readonly { readonly routeAccess: readonly ResourceRouteRequirement[] }[]): NavigationGuard {
  const evaluateRoute = createResourceRouteAccess(resources)
  return (to) => {
    const routeAccess = typeof to.name === 'string' ? evaluateRoute(to.name, access) : undefined
    const allowed = routeAccess ?? allowsExtraordinaryRoute(to.meta, access)
    return allowed ? true : (getDefaultAuthenticatedRouteLocation() ?? { path: '/' })
  }
}

export function createAuthGuard(): NavigationGuard {
  return async (to) => {
    const isSetup = to.name === 'auth-setup'
    const isLoginEntry = to.path === '/' || to.name === 'auth-login'
    const needsIdentity = isSetup || isLoginEntry || Boolean(to.meta.requiresAuth)
    if (!needsIdentity) return true

    let authenticated = false
    try {
      authenticated = Boolean(await loadIdentity())
    } catch {
      return true
    }

    if (authenticated) {
      if (!isSetup && !isLoginEntry) return true
      return getDefaultAuthenticatedRouteLocation() ?? (to.name === 'auth-login' ? true : { name: 'auth-login' })
    }

    const needsSetup = await loadSetupStatus()
    if (isSetup) return needsSetup || { name: 'auth-login' }
    if (to.meta.requiresAuth) savePostLoginRedirect(to.fullPath)
    if (needsSetup) return { name: 'auth-setup' }
    return to.path === '/' || to.meta.requiresAuth ? { name: 'auth-login' } : true
  }
}
