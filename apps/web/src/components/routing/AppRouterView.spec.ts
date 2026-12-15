import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { defineComponent, h, nextTick } from 'vue'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'
import { afterEach, expect, it, vi } from 'vitest'
import { keyManager } from '@/stores/keyManager'
import AppRouterView from './AppRouterView.vue'

afterEach(() => vi.restoreAllMocks())

function page(name: string, outlet = false) {
  return defineComponent(() => () => h('section', { id: name }, outlet ? h(AppRouterView, null, { default: () => 'default' }) : name))
}

async function visit(path: string) {
  let finish!: () => void
  const loading = defineComponent(async () => {
    await new Promise<void>((resolve) => {
      finish = resolve
    })
    return () => h('form', 'ready')
  })
  const detail = page('detail', true)
  const list = page('list')
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: '/',
        name: 'shell',
        component: page('shell', true),
        children: [
          { path: 'roles', name: 'roles-list', component: list },
          {
            path: 'roles/:roleId',
            name: 'roles-detail',
            component: detail,
            children: [
              { path: 'permissions', name: 'roles-permissions', component: page('permissions', true), children: [{ path: 'deep/:memberId', name: 'member', component: page('member') }] },
              { path: 'edit', name: 'edit', component: page('edit') },
              { path: 'loading', name: 'loading', component: loading },
              { path: 'group', children: [{ path: 'deep', name: 'grouped', component: page('grouped') }] },
              { path: 'permissions/:id/detail/inspect', name: 'inspect', component: page('inspect') },
            ],
          },
          { path: 'roles/:roleId/permissions/:id/detail', name: 'flat', component: page('flat') },
          { path: 'users/:userId/detail', component: detail, children: [{ path: '', name: 'user-default', component: list }] },
        ],
      },
    ],
  })
  await router.push(path)
  const view = mount(RouterView, { global: { plugins: [createPinia(), router] } })
  const sections = () => view.findAll('section').map((node) => node.element)
  return { view, sections, router, finish: () => finish() }
}

it.each([
  ['/roles', '/roles/7/permissions', 'shell detail permissions', 1],
  ['/roles/7/permissions', '/roles/7/edit', 'shell detail edit', 2],
  ['/roles/7/permissions', '/roles/8/permissions', 'shell detail permissions', 1],
  ['/roles/7/permissions?filter=a#top', '/roles/7/permissions?filter=b#end', 'shell detail permissions', 3],
  ['/users/7/detail', '/users/8/detail', 'shell detail list', 1],
  ['/roles/7/permissions', '/roles/7/permissions/deep/9', 'shell detail permissions member', 3],
  ['/roles/7', '/roles/7/group/deep', 'shell detail grouped', 2],
  ['/roles/7/permissions', '/roles/7/permissions/9/detail', 'shell flat', 1],
  ['/roles/7/permissions', '/roles/7/permissions/9/detail/inspect', 'shell detail inspect', 2],
] as const)('keeps only the shared outlets from %s to %s', async (from, to, expected, shared) => {
  const warn = vi.spyOn(console, 'warn')
  const { sections, router } = await visit(from)
  const before = sections()
  await router.push(to)
  await nextTick()
  const after = sections()
  expect(after.map((node) => node.id)).toEqual(expected.split(' '))
  expect(before.filter((node) => after.includes(node))).toHaveLength(shared)
  expect(warn.mock.calls.flat().join(' ')).not.toContain('Discarded invalid param')
})

it('refreshes the selected outlet and its descendants', async () => {
  const { sections } = await visit('/roles/7/permissions')
  const [, detail, permissions] = sections()
  keyManager().triggerChange('roles-permissions')
  await nextTick()
  expect(sections()[1]).toBe(detail)
  const refreshed = sections()[2]
  expect(refreshed).not.toBe(permissions)
  keyManager().triggerChange('roles-detail')
  await nextTick()
  expect(sections()[1]).not.toBe(detail)
  expect(sections()[2]).not.toBe(refreshed)
})

it('renders the default slot before any record matches', () => {
  const router = createRouter({ history: createMemoryHistory(), routes: [] })
  const view = mount(AppRouterView, { slots: { default: 'empty' }, global: { plugins: [router, createPinia()] } })
  expect(view.text()).toBe('empty')
})

it('restores the parent default only when Back leaves its children', async () => {
  const { view, router } = await visit('/roles/7')
  expect(view.text()).toBe('default')
  await router.push('/roles/7/edit')
  expect(view.text()).toBe('edit')
  await router.push('/roles/7/group/deep')
  expect(view.text()).toBe('grouped')
  router.back()
  await flushPromises()
  expect(view.text()).toBe('edit')
  router.back()
  await flushPromises()
  expect(view.text()).toBe('default')
})

it('hides the parent default on direct entry, including while a child loads', async () => {
  const { view, finish } = await visit('/roles/7/loading')
  expect(view.find('[role="progressbar"]').exists()).toBe(true)
  expect(view.text()).not.toContain('default')
  finish()
  await flushPromises()
  expect(view.text()).toBe('ready')
})
