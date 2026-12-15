import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { createMemoryHistory, createRouter, type RouteRecordRaw } from 'vue-router'
import { createRoutesContext, resolveOptions, type EditableTreeNode } from 'vue-router/unplugin'
import { afterEach, describe, expect, it } from 'vitest'
import type { NavigationModule } from '@/manifest/contract'
import { navigation } from '@/manifest/navigation'
import { fileRouteOptions } from '../file-routing'

const fixtures: string[] = []
afterEach(async () => Promise.all(fixtures.splice(0).map((fixture) => rm(fixture, { recursive: true, force: true }))))

async function scan(files: Record<string, string>, entries: readonly NavigationModule[] = []) {
  const root = await mkdtemp(join(tmpdir(), 'carta-routes-'))
  fixtures.push(root)
  for (const [relative, source] of Object.entries(files)) {
    const file = join(root, 'src/routes', relative)
    await mkdir(dirname(file), { recursive: true })
    await writeFile(file, source)
  }
  return readRoutes(root, entries)
}

async function readRoutes(root: string, entries: readonly NavigationModule[]) {
  let routes: RouteRecordRaw[] = []
  const options = fileRouteOptions(entries)
  const context = createRoutesContext(
    resolveOptions({
      ...options,
      root,
      dts: false,
      watch: false,
      async beforeWriteFiles(tree) {
        await options.beforeWriteFiles?.(tree)
        const record = (node: EditableTreeNode): RouteRecordRaw => ({
          path: node.path,
          ...(node.name ? { name: node.name } : {}),
          ...(node.component ? { component: { name: node.component.slice(join(root, 'src/routes').length + 1), render: () => null } } : {}),
          meta: Object.fromEntries(Object.entries(node.meta)),
          children: node.children.map(record),
        })
        routes = tree.children.map(record)
      },
    })
  )
  try {
    await context.scanPages(false)
  } finally {
    context.stopWatcher()
  }
  return createRouter({ history: createMemoryHistory(), routes })
}

const outlet = '<template><div><RouterView /></div></template>\n'
const page = '<template><div>page</div></template>\n'

describe('native file routing', () => {
  it('marks the public login and authenticated settings routes correctly', async () => {
    const router = await readRoutes(fileURLToPath(new URL('../../..', import.meta.url)), navigation)
    expect(router.resolve('/settings/users')).toMatchObject({ name: 'settings-users', meta: { requiresAuth: true } })
    expect(router.resolve('/auth/login').name).toBe('auth-login')
    expect(router.resolve('/auth/login').meta.requiresAuth).toBeUndefined()
  })

  it.each([
    ['users/[userId]/detail/roles/[roleId]/detail.route.vue', ['users/[userId]/detail.route.vue', 'users/[userId]/detail/roles/[roleId]/detail.route.vue']],
    ['users/[userId]/detail.roles.[roleId].detail.route.vue', ['users/[userId]/detail.roles.[roleId].detail.route.vue']],
  ])('keeps the same URL, params, and name for %s', async (destination, rendered) => {
    const router = await scan({ 'users/[userId]/detail.route.vue': outlet, [destination]: page })
    const route = router.resolve('/users/u1/detail/roles/r1/detail')
    expect(route).toMatchObject({ name: 'users-detail-roles-detail', params: { userId: 'u1', roleId: 'r1' } })
    expect(route.matched.flatMap((match) => match.components?.default.name ?? [])).toEqual(rendered)
  })

  it('supports groups, layouts, empty index children, dotted replacement, and param grammar', async () => {
    const router = await scan({
      '(authenticated)/authenticated.layout.vue': '<route>{ "meta": { "requiresAuth": false, "title": "Accounts" } }</route>' + outlet,
      '(authenticated)/users/[userId]/detail.route.vue': '<template><RouterView v-if="ready" /></template>',
      '(authenticated)/users/[userId]/detail/index.route.vue': page,
      '(authenticated)/users/[userId]/detail/roles/[roleId]/detail.route.vue': outlet,
      '(authenticated)/users/[userId]/detail/roles/[roleId]/detail.permissions.[permissionId].detail.route.vue': page,
      '(public)/docs/[[lang]]/[...path].route.vue': page,
      '(public)/tags/[[...tags]].route.vue': page,
    })
    const route = router.resolve('/users/u1/detail/roles/r1/detail/permissions/p1/detail')
    expect(route).toMatchObject({ name: 'users-detail-roles-detail-permissions-detail', params: { userId: 'u1', roleId: 'r1', permissionId: 'p1' }, meta: { requiresAuth: true, title: 'Accounts' } })
    expect(route.matched.flatMap((match) => match.components?.default.name ?? [])).toEqual([
      '(authenticated)/authenticated.layout.vue',
      '(authenticated)/users/[userId]/detail.route.vue',
      '(authenticated)/users/[userId]/detail/roles/[roleId]/detail.permissions.[permissionId].detail.route.vue',
    ])
    expect(router.resolve('/users/7/detail').name).toBe('users-detail')
    expect(router.resolve('/docs/en/a.b').params).toEqual({ lang: 'en', path: 'a.b' })
    expect(router.resolve('/tags/a/b').params).toEqual({ tags: 'a/b' })
  })

  it('rejects invalid layouts, missing outlets, and duplicate routes', async () => {
    await expect(scan({ '(public)/first.layout.vue': outlet, '(public)/second.layout.vue': outlet })).rejects.toThrow(/multiple layouts/)
    await expect(scan({ '(public).route.vue': outlet, '(public)/first.layout.vue': outlet })).rejects.toThrow(/overwrite parent component/)
    await expect(scan({ 'users/[userId]/detail.route.vue': page, 'users/[userId]/detail/index.route.vue': page })).rejects.toThrow(/detail\.route\.vue/)
    await expect(
      scan({
        'users/[userId]/detail.route.vue': '<script setup>const text = `<RouterView />`</script><template><!-- <RouterView /> --><div /></template>',
        'users/[userId]/detail/index.route.vue': page,
      })
    ).rejects.toThrow(/detail\.route\.vue/)
    await expect(
      scan({
        'one.route.vue': '<route>{ "path": "/same", "name": "one" }</route><template><div /></template>',
        'two.route.vue': '<route>{ "path": "/same", "name": "two" }</route><template><div /></template>',
      })
    ).rejects.toThrow(/Duplicate route path/)
    await expect(
      scan({
        'users/[userId]/detail.route.vue': outlet,
        'users/[userId]/detail/roles/[roleId]/detail.route.vue': page,
        'users/[userId]/detail.roles.[roleId].detail.route.vue': page,
      })
    ).rejects.toThrow(/Duplicate route (?:name|path)/)
  })

  it.each(['settings/index.route.vue', 'settings/users/archive.route.vue', 'other/users.route.vue', 'settings/[section].route.vue'])(
    'rejects a module entry for %s at the wrong depth, group, or path',
    async (file) => {
      const entries: NavigationModule[] = [
        { kind: 'module', name: 'settings', title: 'Settings', icon: 'folder', routes: [{ to: { name: 'settings-users' }, permission: null, title: 'Users', icon: 'folder' }] },
      ]
      await expect(scan({ [file]: '<route>{ "name": "settings-users" }</route>' + page }, entries)).rejects.toThrow(/Expected structure: \/settings\/<submodule>/)
    }
  )
})
