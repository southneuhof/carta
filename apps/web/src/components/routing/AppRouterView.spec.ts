import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp, defineComponent, h, nextTick, onMounted, onUnmounted } from 'vue'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'
import AppRouterView from './AppRouterView.vue'

type Counters = Record<string, { mounts: number; unmounts: number }>
const mounted: (() => void)[] = []

afterEach(() => {
  mounted.splice(0).forEach((unmount) => unmount())
  vi.useRealTimers()
})

const tracked = (name: string, counters: Counters, outlet = false, fallback?: string) =>
  defineComponent({
    name,
    setup() {
      const counter = (counters[name] ??= { mounts: 0, unmounts: 0 })
      onMounted(() => counter.mounts++)
      onUnmounted(() => counter.unmounts++)
      return () =>
        h('section', { 'data-route': name }, [name, outlet ? h(AppRouterView, null, fallback ? { default: () => h('article', { 'data-route-default': fallback }, fallback) } : undefined) : null])
    },
  })

async function settle() {
  await nextTick()
  await vi.runAllTimersAsync()
  await nextTick()
}

async function mountRoutes(initialPath: string) {
  vi.useFakeTimers()
  const counters: Counters = {}
  const loadingStarted = vi.fn()
  let releaseLoading: (() => void) | undefined
  const LoadingCase = defineComponent({
    setup() {
      loadingStarted()
      return new Promise<() => ReturnType<typeof h>>((resolve) => {
        releaseLoading = () => resolve(() => h('form', { 'data-route': 'loading-case' }, 'loading-case'))
      })
    },
  })
  const Detail = tracked('detail', counters, true)
  const List = tracked('list', counters)
  const Deep = tracked('deep', counters)
  const Grouped = tracked('grouped', counters)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: '/',
        name: 'shell',
        component: tracked('shell', counters, true),
        children: [
          { path: 'roles', name: 'roles-list', component: List },
          {
            path: 'roles/:roleId',
            name: 'roles-detail',
            component: Detail,
            children: [
              {
                path: 'permissions',
                name: 'roles-permissions',
                component: tracked('permissions', counters, true),
                children: [{ path: 'deep/:memberId', name: 'roles-permissions-deep', component: Deep }],
              },
              { path: 'edit', name: 'roles-update', component: tracked('edit', counters) },
              { path: 'group', children: [{ path: 'deep', name: 'roles-grouped', component: Grouped }] },
              { path: 'permissions/:permissionId/detail/inspect', name: 'roles-permission-inspect', component: Grouped },
            ],
          },
          { path: 'roles/:roleId/permissions/:permissionId/detail', name: 'permission-detail', component: Deep },
          { path: 'users/:userId/detail', component: Detail, children: [{ path: '', name: 'user-default', component: List }] },
          {
            path: 'test-sets/:setId',
            name: 'test-set-detail',
            component: tracked('test-set', counters, true, 'case-list'),
            children: [
              { path: 'cases/create', name: 'test-set-case-create', component: tracked('create-case', counters) },
              { path: 'cases/:caseId/edit', name: 'test-set-case-edit', component: tracked('edit-case', counters) },
              { path: 'cases/:caseId/loading', name: 'test-set-case-loading', component: LoadingCase },
            ],
          },
        ],
      },
    ],
  })
  await router.push(initialPath)
  await router.isReady()
  const host = document.createElement('div')
  document.body.appendChild(host)
  const app = createApp(defineComponent(() => () => h(RouterView)))
  app.component(
    'Transition',
    defineComponent({
      setup:
        (_, { slots }) =>
        () =>
          slots.default?.(),
    })
  )
  app.use(router).mount(host)
  await settle()
  mounted.push(() => {
    releaseLoading?.()
    app.unmount()
    host.remove()
  })
  return { counters, host, loadingStarted, releaseLoading: () => releaseLoading?.(), router }
}

describe('AppRouterView', () => {
  it('preserves mounted ancestors across sibling, deep, and query/hash changes, and remounts on param changes', async () => {
    const { counters, router } = await mountRoutes('/roles/7/permissions?filter=open#top')
    await router.push('/roles/7/permissions?filter=closed#bottom')
    await settle()
    expect([counters.shell.mounts, counters.detail.mounts, counters.permissions.mounts]).toEqual([1, 1, 1])

    await router.push('/roles/7/permissions/deep/9')
    await settle()
    expect([counters.detail.mounts, counters.permissions.mounts, counters.deep.mounts]).toEqual([1, 1, 1])

    await router.push('/roles/7/edit')
    await settle()
    expect([counters.detail.mounts, counters.permissions.unmounts, counters.edit.mounts]).toEqual([1, 1, 1])

    await router.push('/roles/8/permissions')
    await settle()
    expect([counters.shell.mounts, counters.detail.mounts, counters.permissions.mounts]).toEqual([1, 2, 2])
  })

  it('remounts unnamed parents on param change, skips componentless records, and handles flat destinations', async () => {
    const unnamed = await mountRoutes('/users/7/detail')
    await unnamed.router.push('/users/8/detail')
    await settle()
    expect([unnamed.counters.detail.mounts, unnamed.counters.list.mounts]).toEqual([2, 2])

    const grouped = await mountRoutes('/roles/7/group/deep')
    expect(grouped.host.querySelector('[data-route="grouped"]')).not.toBeNull()

    const flat = await mountRoutes('/roles/7/permissions')
    await flat.router.push('/roles/7/permissions/9/detail/inspect')
    await settle()
    expect([flat.counters.detail.mounts, flat.counters.permissions.unmounts]).toEqual([1, 1])

    await flat.router.push('/roles/7/permissions/9/detail')
    await settle()
    expect([flat.counters.shell.mounts, flat.counters.detail.unmounts]).toEqual([1, 1])
    expect(flat.host.querySelector('[data-route="deep"]')).not.toBeNull()
  })

  it('does not throw when unmatched and coordinates default slot across Back and async child loading', async () => {
    const emptyHost = document.createElement('div')
    const emptyApp = createApp(AppRouterView).use(createRouter({ history: createMemoryHistory(), routes: [] }))
    expect(() => emptyApp.mount(emptyHost)).not.toThrow()
    mounted.push(() => emptyApp.unmount())

    const { host, loadingStarted, releaseLoading, router } = await mountRoutes('/test-sets/7')
    expect(host.querySelector('[data-route-default="case-list"]')).not.toBeNull()

    await router.push('/test-sets/7/cases/create')
    await settle()
    expect(host.querySelector('[data-route="create-case"]')).not.toBeNull()
    expect(host.querySelector('[data-route-default="case-list"]')).toBeNull()

    router.back()
    await settle()
    expect(host.querySelector('[data-route-default="case-list"]')).not.toBeNull()

    await router.push('/test-sets/7/cases/3/loading')
    await settle()
    expect(loadingStarted).toHaveBeenCalledTimes(1)
    expect(host.querySelector('[role="progressbar"]')).not.toBeNull()
    expect(host.querySelector('[data-route-default="case-list"]')).toBeNull()

    releaseLoading()
    await settle()
    expect(host.querySelector('[data-route="loading-case"]')).not.toBeNull()
  })
})
