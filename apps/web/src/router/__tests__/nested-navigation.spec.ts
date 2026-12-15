import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { tmpdir } from 'node:os'
import { createApp, defineComponent, h, type Component } from 'vue'
import { createMemoryHistory, createRouter, RouterView, type RouteRecordRaw } from 'vue-router'
import { createRoutesContext, resolveOptions, type EditableTreeNode } from 'vue-router/unplugin'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineDetail, defineResource, defineTable, DetailView, FrameworkPlugin } from '@southneuhof/loom'
import AppRouterView from '@/components/routing/AppRouterView.vue'
import { z } from 'zod/v4'
import { applyFileRouteConventions, staticRouteName } from '../file-routing'

const cleanup: (() => void | Promise<void>)[] = []
afterEach(() => Promise.all(cleanup.splice(0).map((run) => run())).finally(() => vi.useRealTimers()))

type Row = { id: string }
const rowSchema = z.object({ id: z.string() })
const makeRoles = (key: string, userId: string) =>
  defineResource({
    key,
    identity: (record: Row) => record.id,
    list: {
      permission: null,
      route: { name: 'settings-users-detail-role-assignments', params: { userId } },
      ...defineTable({ schema: rowSchema, columns: {} }),
      load: async () => ({ data: [] as Row[] }),
    },
    detail: {
      permission: null,
      route: { name: 'settings-users-detail', params: () => ({ userId }) },
      ...defineDetail({ schema: rowSchema, fields: {} }),
      load: async ({ id }) => ({ id: String(id) }),
    },
  })

describe('generated nested navigation', () => {
  it('keeps nested return routes scoped to their declared parent identity', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/users/:userId/detail', name: 'settings-users-detail', component: { template: '<div />' } },
        { path: '/users/:userId/detail/roles', name: 'settings-users-detail-role-assignments', component: { template: '<div />' } },
      ],
    })
    await router.push('/users/u1/detail')
    const host = document.createElement('div')
    document.body.appendChild(host)
    const app = createApp({
      render: () => h('div', [h(DetailView as Component, { resource: makeRoles('child-route', 'u1'), id: 'r1' }), h(DetailView as Component, { resource: makeRoles('child-route', 'u2'), id: 'r1' })]),
    })
      .use(router)
      .use(FrameworkPlugin)
    app.mount(host)
    cleanup.push(() => (app.unmount(), host.remove()))
    expect([...host.querySelectorAll('a[aria-label="Back"]')].map((link) => link.getAttribute('href'))).toEqual(['/users/u1/detail/roles', '/users/u2/detail/roles'])
  })

  it('uses scoped page Back on fresh direct entry', async () => {
    vi.useFakeTimers()
    const roles = makeRoles('fixture-roles', 'u1')
    const components: Record<string, ReturnType<typeof defineComponent>> = {
      'authenticated.layout.vue': defineComponent(() => () => h('div', ['shell', h(AppRouterView)])),
      'detail.route.vue': defineComponent(() => () => h('div', ['user-detail', h(AppRouterView)])),
      'index.route.vue': defineComponent(() => () => h('div', 'role-list')),
      'detail.roles.[roleId].detail.route.vue': defineComponent(() => () => h('div', ['role-detail', h(DetailView as Component, { resource: roles, id: 'r1', title: 'Role' })])),
    }
    const root = await mkdtemp(join(tmpdir(), 'nested-navigation-'))
    cleanup.push(() => rm(root, { recursive: true, force: true }))
    for (const [relative, value] of Object.entries({
      '(authenticated)/authenticated.layout.vue': '<template><RouterView /></template>',
      '(authenticated)/users/[userId]/detail.route.vue': '<template><RouterView /></template>',
      '(authenticated)/users/[userId]/detail/roles/index.route.vue': '<route>{ "name": "settings-users-detail-role-assignments" }</route><template><div /></template>',
      '(authenticated)/users/[userId]/detail.roles.[roleId].detail.route.vue': '<route>{ "name": "settings-users-detail" }</route><template><div /></template>',
    })) {
      const file = join(root, relative)
      await mkdir(dirname(file), { recursive: true })
      await writeFile(file, value)
    }
    let routes: RouteRecordRaw[] = []
    const context = createRoutesContext(
      resolveOptions({
        root,
        routesFolder: '.',
        extensions: ['.route.vue', '.layout.vue'],
        dts: false,
        watch: false,
        getRouteName: staticRouteName,
        beforeWriteFiles(tree) {
          applyFileRouteConventions(tree)
          const record = (node: EditableTreeNode): RouteRecordRaw => ({
            path: node.path,
            ...(node.name ? { name: node.name } : {}),
            ...(node.component ? { component: components[node.component.split('/').at(-1)!] } : {}),
            meta: { ...node.meta } as RouteRecordRaw['meta'],
            children: node.children.map(record),
          })
          routes = tree.children.map(record)
        },
      })
    )
    await context.scanPages(false)
    context.stopWatcher()
    const router = createRouter({ history: createMemoryHistory(), routes })
    await router.push('/users/u1/detail/roles/r1/detail')
    const host = document.createElement('div')
    document.body.appendChild(host)
    const app = createApp(defineComponent(() => () => h(RouterView)))
      .use(router)
      .use(FrameworkPlugin)
    app.mount(host)
    cleanup.push(() => (app.unmount(), host.remove()))
    await vi.runAllTimersAsync()

    const back = host.querySelector<HTMLAnchorElement>('a[aria-label="Back"]')
    expect(back).not.toBeNull()
    expect(host.textContent).not.toContain('user-detail')
    back!.click()
    await vi.runAllTimersAsync()
    expect(router.currentRoute.value.fullPath).toBe('/users/u1/detail/roles')
    expect(host.textContent).toContain('user-detailrole-list')
  })
})
