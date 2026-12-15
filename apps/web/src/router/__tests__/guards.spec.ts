import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createResourceRuntime, defineDetail, defineForm, defineResource, type ResourceRouteRequirement } from '@southneuhof/loom'
import { z } from 'zod/v4'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'
import { createApp, defineComponent, h, nextTick, onMounted } from 'vue'
import { clearIdentity, identity, identityStatus } from '@/framework/identity'
import { consumePostLoginRedirect } from '@/utils/post-login-redirect'
import { createAuthGuard, createResourceAccessGuard } from '../guards'

const Page = defineComponent({ render: () => null })
const detailSurface = defineDetail({ schema: z.object({ id: z.string() }), fields: {} })
const createForm = defineForm({ schema: z.object({ name: z.string() }), fields: { name: { renderer: 'text' } }, submit: async ({ name }) => ({ id: 'created', name }) })
const updateForm = defineForm({ schema: z.object({ name: z.string().optional() }), fields: { name: { renderer: 'text' } } })

const meProfile = (grants: string[]) =>
  Response.json({
    data: { userId: 'user-1', user: { id: 'user-1', name: 'User', email: 'user@example.com', statusCode: 'active' }, roleCodes: [], permissions: grants },
  })

function buildRouter(grants?: string[], resources: readonly { readonly routeAccess: readonly ResourceRouteRequirement[] }[] = []) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: Page },
      { path: '/auth/login', name: 'auth-login', component: Page, meta: { requiresAuth: false } },
      { path: '/dashboard', name: 'dashboard', component: Page, meta: { requiresAuth: true } },
      { path: '/settings/users', name: 'settings-users', component: Page, meta: { requiresAuth: true } },
      { path: '/settings/users/create', name: 'settings-users-create', component: Page, meta: { requiresAuth: true } },
      { path: '/settings/users/:userId/edit', name: 'settings-users-edit', component: Page, meta: { requiresAuth: true } },
      { path: '/settings/roles/create', name: 'settings-roles-create', component: Page, meta: { requiresAuth: true } },
      { path: '/settings/roles/:roleId/detail', name: 'settings-roles-detail', component: Page, meta: { requiresAuth: true } },
      { path: '/reports/audit', name: 'reports-audit', component: Page, meta: { requiresAuth: true, permission: 'view-audit' } },
    ],
  })
  router.beforeEach(createAuthGuard())
  if (grants !== undefined) {
    const allowed = new Set(grants)
    const runtime = createResourceRuntime({ adapters: { access: { allows: ({ permission }) => !permission || allowed.has(permission) } } })
    router.beforeEach(createResourceAccessGuard(runtime, resources))
  }
  return router
}

describe('router guards', () => {
  const fetchMock = vi.fn<typeof fetch>()

  beforeEach(() => {
    window.sessionStorage.clear()
    clearIdentity()
    identityStatus.value = 'unknown'
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })
  afterEach(() => {
    clearIdentity()
    vi.unstubAllGlobals()
  })

  it('redirects anonymous users to login and saves post-login redirect', async () => {
    fetchMock.mockResolvedValue(Response.json({ error: 'unauthorized' }, { status: 401 }))
    const router = buildRouter()
    for (const path of ['/auth/login', '/', '/settings/users?page=2']) {
      await router.push(path)
      expect(router.currentRoute.value.name).toBe('auth-login')
    }
    expect(consumePostLoginRedirect()).toBe('/settings/users?page=2')
  })

  it('redirects authenticated users away from root and login, and keeps route on /me server errors', async () => {
    fetchMock.mockResolvedValue(meProfile(['list-users']))
    const authed = buildRouter()
    for (const path of ['/', '/auth/login']) {
      await authed.push(path)
      expect(authed.currentRoute.value.name).toBe('dashboard')
    }

    clearIdentity()
    identityStatus.value = 'unknown'
    fetchMock.mockRejectedValue(new Error('network down'))
    const failing = buildRouter()
    await failing.push('/settings/users')
    expect(failing.currentRoute.value.name).toBe('settings-users')
  })

  it('enforces resource and meta permissions and blocks denied views before mount', async () => {
    fetchMock.mockResolvedValue(meProfile(['create-users', 'view-roles']))
    const users = defineResource({
      key: 'users',
      identity: (record: { id: string }) => record.id,
      create: { permission: 'create-users', route: { name: 'settings-users-create' }, ...createForm },
      update: {
        permission: 'update-users',
        route: { name: 'settings-users-edit', params: (id) => ({ userId: String(id) }) },
        load: async ({ id }) => ({ id: String(id), name: 'One' }),
        ...updateForm,
        submit: async (input: (typeof updateForm.schema)['_output'], { id }) => ({ id, name: input.name ?? 'One' }),
      },
    })
    const roles = defineResource({
      key: 'roles',
      identity: (record: { id: string }) => record.id,
      create: { permission: 'create-roles', route: { name: 'settings-roles-create' }, ...createForm },
      detail: { permission: 'view-roles', route: { name: 'settings-roles-detail', params: (id) => ({ roleId: String(id) }) }, ...detailSurface, load: async ({ id }) => ({ id: String(id) }) },
    })
    const router = buildRouter(['create-users', 'view-roles'], [users, roles])

    for (const [path, expected] of [
      ['/settings/users/create', 'settings-users-create'],
      ['/settings/users/42/edit', 'dashboard'],
      ['/settings/roles/create', 'dashboard'],
      ['/settings/roles/r-1/detail', 'settings-roles-detail'],
      ['/reports/audit', 'dashboard'],
    ]) {
      await router.push(path)
      expect(router.currentRoute.value.name).toBe(expected)
    }

    identity.value = { userId: 'user-1', user: { id: 'user-1', name: 'User', email: 'user@example.com', statusCode: 'active' }, roleCodes: [], permissions: [] }
    const mounted = vi.fn()
    const Denied = defineComponent({ setup: () => (onMounted(mounted), () => h('div', 'Denied')) })
    const deniedRouter = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/dashboard', name: 'dashboard', component: Page },
        { path: '/settings/roles/:roleId/detail', name: 'settings-roles-detail', component: Denied },
      ],
    })
    deniedRouter.beforeEach(createResourceAccessGuard(createResourceRuntime({ adapters: { access: { allows: () => false } } }), [roles]))
    const app = createApp({ render: () => h(RouterView) }).use(deniedRouter)
    await deniedRouter.push('/settings/roles/r-1/detail')
    await deniedRouter.isReady()
    app.mount(document.createElement('div'))
    await nextTick()
    expect(deniedRouter.currentRoute.value.name).toBe('dashboard')
    expect(mounted).not.toHaveBeenCalled()
    app.unmount()
  })
})
