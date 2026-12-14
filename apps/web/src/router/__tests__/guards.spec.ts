import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createResourceRuntime, defineDetail, defineForm, defineResource } from '@southneuhof/loom'
import type { RecordLoadContext } from '@southneuhof/loom'
import { z } from 'zod/v4'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'
import { createApp, defineComponent, h, nextTick, onMounted } from 'vue'
import { clearIdentity, identity, identityStatus } from '@/framework/identity'
import { consumePostLoginRedirect } from '@/utils/post-login-redirect'
import { createAuthGuard, createResourceAccessGuard } from '../guards'

const Page = defineComponent({ render: () => null })
const rowSchema = z.object({ id: z.string() })
const detailSurface = defineDetail({ schema: rowSchema, fields: {} })
const createForm = defineForm({
  schema: z.object({ name: z.string() }),
  fields: { name: { renderer: 'text' } },
  submit: async ({ name }) => ({ id: 'created', name }),
})
const updateForm = defineForm({ schema: z.object({ name: z.string().optional() }), fields: { name: { renderer: 'text' } } })
const loadRoleDetail = async ({ id }: RecordLoadContext) => ({ id: String(id) })

function meProfile(grants: string[]) {
  return Response.json({
    data: {
      userId: 'user-1',
      user: { id: 'user-1', name: 'User', email: 'user@example.com', statusCode: 'active' },
      roleCodes: [],
      permissions: grants,
    },
  })
}

function buildRouter(grants?: string[], resources: readonly { readonly routeAccess: readonly import('@southneuhof/loom').ResourceRouteRequirement[] }[] = []) {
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

  it('redirects anonymous users from root and protected routes to login and saves post-login redirect', async () => {
    fetchMock.mockResolvedValue(Response.json({ error: 'unauthorized' }, { status: 401 }))
    const router = buildRouter()

    await router.push('/auth/login')
    expect(router.currentRoute.value.name).toBe('auth-login')

    await router.push('/')
    expect(router.currentRoute.value.name).toBe('auth-login')

    await router.push('/settings/users?page=2')
    expect(router.currentRoute.value.name).toBe('auth-login')
    expect(consumePostLoginRedirect()).toBe('/settings/users?page=2')
  })

  it('redirects authenticated users away from root and login to the default route', async () => {
    fetchMock.mockResolvedValue(meProfile(['list-users']))
    const router = buildRouter()

    await router.push('/')
    expect(router.currentRoute.value.name).toBe('dashboard')

    await router.push('/auth/login')
    expect(router.currentRoute.value.name).toBe('dashboard')
  })

  it('keeps the route when /me fails with a server error instead of clearing session', async () => {
    fetchMock.mockRejectedValue(new Error('network down'))
    const router = buildRouter()

    await router.push('/settings/users')
    expect(router.currentRoute.value.name).toBe('settings-users')
  })

  it('enforces resource route permissions and extraordinary route meta permissions', async () => {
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
      detail: {
        permission: 'view-roles',
        route: { name: 'settings-roles-detail', params: (id) => ({ roleId: String(id) }) },
        ...detailSurface,
        load: loadRoleDetail,
      },
    })

    const router = buildRouter(['create-users', 'view-roles'], [users, roles])

    await router.push('/settings/users/create')
    expect(router.currentRoute.value.name).toBe('settings-users-create')

    await router.push('/settings/users/42/edit')
    expect(router.currentRoute.value.name).toBe('dashboard')

    await router.push('/settings/roles/create')
    expect(router.currentRoute.value.name).toBe('dashboard')

    await router.push('/settings/roles/r-1/detail')
    expect(router.currentRoute.value.name).toBe('settings-roles-detail')

    await router.push('/reports/audit')
    expect(router.currentRoute.value.name).toBe('dashboard')
  })

  it('blocks a denied view before the route component mounts', async () => {
    identity.value = {
      userId: 'user-1',
      user: { id: 'user-1', name: 'User', email: 'user@example.com', statusCode: 'active' },
      roleCodes: [],
      permissions: [],
    }
    const mounted = vi.fn()
    const Denied = defineComponent({
      setup() {
        onMounted(mounted)
        return () => h('div', 'Denied')
      },
    })
    const roles = defineResource({
      key: 'roles',
      identity: (record: { id: string }) => record.id,
      detail: {
        permission: 'view-roles',
        route: { name: 'settings-roles-detail', params: (id) => ({ roleId: String(id) }) },
        ...detailSurface,
        load: loadRoleDetail,
      },
    })
    const runtime = createResourceRuntime({ adapters: { access: { allows: () => false } } })
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/dashboard', name: 'dashboard', component: Page },
        { path: '/settings/roles/:roleId/detail', name: 'settings-roles-detail', component: Denied },
      ],
    })
    router.beforeEach(createResourceAccessGuard(runtime, [roles]))

    const host = document.createElement('div')
    const app = createApp({ render: () => h(RouterView) })
    app.use(router)
    await router.push('/settings/roles/r-1/detail')
    await router.isReady()
    app.mount(host)
    await nextTick()

    expect(router.currentRoute.value.name).toBe('dashboard')
    expect(mounted).not.toHaveBeenCalled()
    app.unmount()
  })
})
