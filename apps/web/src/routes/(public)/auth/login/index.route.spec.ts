import { flushPromises, mount } from '@vue/test-utils'
import { createResourceRuntime } from '@southneuhof/loom'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, expect, it, vi } from 'vitest'
import { accessAdapter } from '@/framework/adapters/bundle'
import { clearIdentity, identity } from '@/framework/identity'
import { routeAccess } from '@/framework/routeAccess'
import { createAuthGuard, createResourceAccessGuard } from '@/router/guards'
import { profile } from '@/test/identity'
import { savePostLoginRedirect } from '@/utils/post-login-redirect'
import Login from './index.route.vue'

afterEach(() => {
  clearIdentity()
  vi.unstubAllGlobals()
})

const email = 'alice@example.com'
const password = 'secret'

async function submit(failure?: 'credentials' | 'network' | 'identity' | 'cleanup' | 'anonymous' | 'navigation' | 'no-access', permissions = ['list-users']) {
  const component = { render: () => null }
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component },
      { path: '/auth/login', name: 'auth-login', component },
      { path: '/settings/users', name: 'settings-users', component, meta: { requiresAuth: true } },
      { path: '/settings/roles', name: 'settings-roles', component, meta: { requiresAuth: true } },
      { path: '/settings/permissions', name: 'settings-permissions', component, meta: { requiresAuth: true } },
      { path: '/:path(.*)', name: 'not-found', component },
    ],
  })
  await router.push('/auth/login')
  if (failure === 'navigation') router.removeRoute('settings-users')
  router.beforeEach(createAuthGuard())
  const runtime = createResourceRuntime({ adapters: { access: accessAdapter } })
  router.beforeResolve(createResourceAccessGuard(runtime, [{ routeAccess }]))
  const requests: string[] = []
  vi.stubGlobal('fetch', async (request: Request) => {
    const path = new URL(request.url).pathname
    requests.push(path)
    if (path === '/api/auth/sign-out') {
      if (failure === 'cleanup') throw new Error('private cleanup details')
      return Response.json({ success: true })
    }
    if (path === '/me') {
      if (failure === 'anonymous') return new Response(null, { status: 401 })
      if (failure === 'cleanup' || failure === 'identity') return new Response(null, { status: 503 })
      return profile('alice', failure === 'no-access' ? [] : permissions)
    }
    if (failure === 'network') throw new Error('private network details')
    const body = await request.json()
    if (failure === 'credentials' || body.email !== email || body.password !== password) return new Response(null, { status: 401 })
    return Response.json({ user: { id: 'alice', email } })
  })
  const view = mount(Login, { global: { plugins: [router] } })
  const [name, secret] = view.findAll('input')
  await name.setValue(email)
  await secret.setValue(password)
  await view.get('form').trigger('submit')
  await flushPromises()
  expect(view.get('button[type="submit"]').attributes('disabled')).toBeUndefined()
  return { path: router.currentRoute.value.fullPath, text: view.text(), requests }
}

it.each([
  ['/settings/users?tab=active', '/settings/users?tab=active'],
  ['/dashboard', '/settings/users'],
  ['/auth/login', '/settings/users'],
  ['/', '/settings/users'],
  ['', '/settings/users'],
])('restores the protected destination or selects the first accessible page for "%s"', async (redirect, expected) => {
  if (redirect) savePostLoginRedirect(redirect)
  const { path, requests } = await submit()
  expect(path).toBe(expected)
  expect(identity.value?.userId).toBe('alice')
  expect(requests).toEqual(['/api/auth/sign-in/email', '/me'])
})

it.each([
  [['list-permissions', 'list-roles'], '/settings/roles'],
  [['list-permissions'], '/settings/permissions'],
] as const)('selects the first accessible page after login with %j', async (permissions, expected) => {
  const { path } = await submit(undefined, [...permissions])
  expect(path).toBe(expected)
  expect(identity.value?.userId).toBe('alice')
})

it.each([
  ['credentials', 'Invalid email or password.', false],
  ['network', 'Unable to connect to the server. Please try again.', false],
  ['anonymous', 'Failed to load application access. Please try again.', true],
  ['identity', 'Failed to load application access. Please try again.', true],
  ['navigation', 'Failed to load application access. Please try again.', true],
  ['no-access', 'No pages are accessible for this account.', true],
  ['cleanup', 'Failed to load application access. Please try again.', true],
] as const)('handles %s failure without leaving a session', async (failure, message, signedIn) => {
  const { path, text, requests } = await submit(failure)
  expect(path).toBe('/auth/login')
  expect(text).toContain(message)
  expect(text).not.toContain('private')
  expect(identity.value).toBeNull()
  expect(requests).toEqual(signedIn ? ['/api/auth/sign-in/email', '/me', '/api/auth/sign-out'] : ['/api/auth/sign-in/email'])
})

it('clears the session when the saved destination is inaccessible and there are no other pages', async () => {
  savePostLoginRedirect('/settings/users')
  const { path, text, requests } = await submit('no-access')
  expect(path).toBe('/auth/login')
  expect(text).toContain('No pages are accessible for this account.')
  expect(identity.value).toBeNull()
  expect(requests).toEqual(['/api/auth/sign-in/email', '/me', '/api/auth/sign-out'])
})
