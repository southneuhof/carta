import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FrameworkPlugin } from '@southneuhof/loom'
import { clearIdentity, identity } from '@/framework/identity'
import { savePostLoginRedirect } from '@/utils/post-login-redirect'
import Login from './index.route.vue'

const StubPage = { template: '<div />' }

async function mountLogin() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: StubPage },
      { path: '/auth/login', name: 'auth-login', component: Login },
      { path: '/dashboard', name: 'dashboard', component: StubPage },
      { path: '/settings/users', name: 'settings-users', component: StubPage },
    ],
  })
  await router.push('/auth/login')
  await router.isReady()
  const wrapper = mount(Login, {
    global: {
      plugins: [router, FrameworkPlugin],
    },
  })
  return { wrapper, router }
}

describe('login route', () => {
  const fetchMock = vi.fn<typeof fetch>()

  beforeEach(() => {
    window.sessionStorage.clear()
    clearIdentity()
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    clearIdentity()
    vi.unstubAllGlobals()
  })

  it('signs in, loads /me identity, and navigates to the saved redirect', async () => {
    savePostLoginRedirect('/settings/users')
    fetchMock.mockImplementation(async (input) => {
      const path = new URL(input instanceof Request ? input.url : String(input)).pathname
      if (path === '/api/auth/sign-in/email') {
        return Response.json({ user: { id: 'user-1', name: 'Alice', email: 'alice@example.com' } })
      }
      if (path === '/me') {
        return Response.json({
          data: {
            userId: 'user-1',
            user: { id: 'user-1', name: 'Alice', email: 'alice@example.com', statusCode: 'active' },
            roleCodes: ['admin'],
            permissions: ['list-users'],
          },
        })
      }
      throw new Error(`Unexpected request: ${path}`)
    })

    const { wrapper, router } = await mountLogin()
    const inputs = wrapper.findAll('input')
    await inputs[0]!.setValue('alice@example.com')
    await inputs[1]!.setValue('secret')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(identity.value?.userId).toBe('user-1')
    expect(router.currentRoute.value.fullPath).toBe('/settings/users')
    wrapper.unmount()
  })

  it('shows invalid credentials on 401 without calling sign-out', async () => {
    const called: string[] = []
    fetchMock.mockImplementation(async (input) => {
      const path = new URL(input instanceof Request ? input.url : String(input)).pathname
      called.push(path)
      return Response.json({ error: 'invalid_credentials' }, { status: 401 })
    })

    const { wrapper, router } = await mountLogin()
    const inputs = wrapper.findAll('input')
    await inputs[0]!.setValue('alice@example.com')
    await inputs[1]!.setValue('wrong')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(called).toEqual(['/api/auth/sign-in/email'])
    expect(wrapper.text()).toContain('Invalid email or password.')
    expect(router.currentRoute.value.name).toBe('auth-login')
    wrapper.unmount()
  })

  it('signs out and clears identity when /me fails after sign-in', async () => {
    const called: string[] = []
    fetchMock.mockImplementation(async (input) => {
      const path = new URL(input instanceof Request ? input.url : String(input)).pathname
      called.push(path)
      if (path === '/api/auth/sign-in/email') {
        return Response.json({ user: { id: 'user-1', name: 'Alice', email: 'alice@example.com' } })
      }
      if (path === '/me') return Response.json({ error: 'internal_error' }, { status: 500 })
      if (path === '/api/auth/sign-out') return Response.json({ success: true })
      throw new Error(`Unexpected request: ${path}`)
    })

    const { wrapper, router } = await mountLogin()
    const inputs = wrapper.findAll('input')
    await inputs[0]!.setValue('alice@example.com')
    await inputs[1]!.setValue('secret')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(called).toEqual(['/api/auth/sign-in/email', '/me', '/api/auth/sign-out'])
    expect(identity.value).toBeNull()
    expect(wrapper.text()).toContain('Failed to load application access. Please try again.')
    expect(router.currentRoute.value.name).toBe('auth-login')
    wrapper.unmount()
  })

  it('shows a connection error on network failure', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))

    const { wrapper } = await mountLogin()
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.text()).toContain('Cannot reach the server. Please try again.')
    wrapper.unmount()
  })
})
