import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, expect, it, vi } from 'vitest'
import { clearIdentity, identity, identityStatus } from '@/framework/identity'
import { resetSetupStatus } from '@/framework/setup'
import { profile } from '@/test/identity'
import { consumePostLoginRedirect, savePostLoginRedirect } from '@/utils/post-login-redirect'
import Setup from './index.route.vue'

afterEach(() => {
  clearIdentity()
  resetSetupStatus()
  consumePostLoginRedirect()
  vi.unstubAllGlobals()
})

const name = 'First Admin'
const email = 'first-admin@example.com'
const password = 'example-password'

async function submit(failure?: 'conflict' | 'identity') {
  const component = { render: () => null }
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/auth/setup', name: 'auth-setup', component },
      { path: '/auth/login', name: 'auth-login', component },
      { path: '/dashboard', name: 'dashboard', component },
      { path: '/settings/users', name: 'settings-users', component },
    ],
  })
  await router.push('/auth/setup')
  let created = false
  let signedIn = false
  vi.stubGlobal('fetch', async (request: Request) => {
    switch (new URL(request.url).pathname) {
      case '/api/setup': {
        if (failure === 'conflict') return Response.json({ error: 'conflict' }, { status: 409 })
        const body = await request.json()
        if (body.name !== name || body.email !== email || body.password !== password) return new Response(null, { status: 400 })
        created = true
        return Response.json({ user: { id: 'first-admin', name, email } })
      }
      case '/api/auth/sign-in/email': {
        const body = await request.json()
        if (!created || body.email !== email || body.password !== password) return new Response(null, { status: 401 })
        signedIn = true
        return Response.json({ user: { id: 'first-admin' } })
      }
      case '/me':
        if (!signedIn) return new Response(null, { status: 401 })
        if (failure === 'identity') return Response.json({ error: 'private error details' }, { status: 503 })
        return profile('first-admin', ['view-users'])
      case '/api/auth/sign-out':
        signedIn = false
        return Response.json({ success: true })
      default:
        throw new Error('Unexpected request')
    }
  })

  const view = mount(Setup, { global: { plugins: [router] } })
  try {
    const [nameInput, emailInput, passwordInput] = view.findAll('input')
    await nameInput.setValue(name)
    await emailInput.setValue(email)
    await passwordInput.setValue(password)
    await view.get('form').trigger('submit')
    await flushPromises()
    return { path: router.currentRoute.value.fullPath, alert: view.element.querySelector('[role="alert"]')?.textContent, signedIn }
  } finally {
    view.unmount()
  }
}

it.each([
  ['', '/dashboard'],
  ['/settings/users?tab=active', '/settings/users?tab=active'],
])('creates a session and opens %s or the default page after setup', async (redirect, expected) => {
  if (redirect) savePostLoginRedirect(redirect)
  const result = await submit()
  expect(result.path).toBe(expected)
  expect(result.signedIn).toBe(true)
  expect(identity.value?.userId).toBe('first-admin')
})

it('opens login if another administrator has completed setup', async () => {
  const result = await submit('conflict')
  expect(result.path).toBe('/auth/login')
  expect(result.signedIn).toBe(false)
})

it('clears the session and displays a recovery message when identity fails', async () => {
  const result = await submit('identity')
  expect(result.path).toBe('/auth/setup')
  expect(result.signedIn).toBe(false)
  expect(identityStatus.value).toBe('anonymous')
  expect(result.alert).toContain('Account created. Sign in to continue.')
  expect(result.alert).not.toContain('private error details')
})
