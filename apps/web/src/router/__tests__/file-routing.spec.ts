import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import type { NavigationModule } from '@/manifest/contract'
import { navigation } from '@/manifest/navigation'
import { readRoutes, scan } from './routes'

function group(name: string, target: 'settings-users' | 'settings-roles', pathPrefix?: string): NavigationModule {
  return { kind: 'module', name, pathPrefix, title: name, icon: 'folder', description: '', routes: [{ to: { name: target }, permission: null, title: target, icon: 'folder' }] }
}

const outlet = '<template><div><RouterView /></div></template>\n'
const page = '<template><div>page</div></template>\n'

describe('native file routing', () => {
  it('marks the public login and authenticated settings routes correctly', async () => {
    const root = fileURLToPath(new URL('../../..', import.meta.url))
    const router = await readRoutes(root, navigation)
    expect(router.resolve('/settings/users').name).toBe('settings-users')
    expect(router.resolve('/settings/users').meta.requiresAuth).toBe(true)
    expect(router.resolve('/auth/login').name).toBe('auth-login')
    expect(router.resolve('/auth/login').meta.requiresAuth).toBeUndefined()
  })

  it.each([
    ['users/[userId]/detail/roles/[roleId]/detail.route.vue', ['user', 'role']],
    ['users/[userId]/detail.roles.[roleId].detail.route.vue', ['role']],
  ])('keeps the same URL, params, and name for %s', async (destination, rendered) => {
    const router = await scan({
      'users/[userId]/detail.route.vue': outlet,
      [destination]: page,
    })
    const route = router.resolve('/users/u1/detail/roles/r1/detail')
    expect(route.name).toBe('users-detail-roles-detail')
    expect(route.params).toEqual({ userId: 'u1', roleId: 'r1' })
    expect(route.matched.flatMap((match) => match.components?.default.name ?? [])).toEqual(rendered.map((name) => (name === 'user' ? 'users/[userId]/detail.route.vue' : destination)))
  })

  it('supports intermediate replacement, index replacement, groups, and parameter grammar', async () => {
    const router = await scan({
      '(authenticated)/authenticated.layout.vue': '<route>{ "meta": { "requiresAuth": false, "title": "Accounts" } }</route>' + outlet,
      '(authenticated)/users/[userId]/detail.route.vue': outlet,
      '(authenticated)/users/[userId]/detail/roles/index.route.vue': page,
      '(authenticated)/users/[userId]/detail/roles/[roleId]/detail.route.vue': outlet,
      '(authenticated)/users/[userId]/detail/roles/[roleId]/detail.permissions.[permissionId].detail.route.vue': page,
      '(public)/docs/[[lang]]/[...path].route.vue': page,
      '(public)/tags/[[...tags]].route.vue': page,
    })
    const route = router.resolve('/users/u1/detail/roles/r1/detail/permissions/p1/detail')
    expect(route.name).toBe('users-detail-roles-detail-permissions-detail')
    expect(route.params).toEqual({ userId: 'u1', roleId: 'r1', permissionId: 'p1' })
    expect(route.meta).toMatchObject({ requiresAuth: true, title: 'Accounts' })
    expect(route.matched.flatMap((match) => match.components?.default.name ?? [])).toEqual([
      '(authenticated)/authenticated.layout.vue',
      '(authenticated)/users/[userId]/detail.route.vue',
      '(authenticated)/users/[userId]/detail/roles/[roleId]/detail.permissions.[permissionId].detail.route.vue',
    ])
    expect(router.resolve('/docs/en/a.b').params).toEqual({ lang: 'en', path: 'a.b' })
    expect(router.resolve('/tags/a/b').params).toEqual({ tags: 'a/b' })
  })

  it('accepts an empty index child and a conditional outlet', async () => {
    const router = await scan({
      'users/[userId]/detail.route.vue': '<template><RouterView v-if="ready" /></template>',
      'users/[userId]/detail/index.route.vue': page,
    })
    const route = router.resolve('/users/7/detail')
    expect(route.name).toBe('users-detail')
    expect(route.matched.flatMap((match) => match.components?.default.name ?? [])).toEqual(['users/[userId]/detail.route.vue', 'users/[userId]/detail/index.route.vue'])
  })

  it('rejects competing layouts for one group', async () => {
    await expect(scan({ '(public)/first.layout.vue': outlet, '(public)/second.layout.vue': outlet })).rejects.toThrow(/multiple layouts/)
  })

  it('rejects a layout that would replace a parent page', async () => {
    await expect(scan({ '(public).route.vue': outlet, '(public)/first.layout.vue': outlet })).rejects.toThrow(/overwrite parent component/)
  })

  it.each(['users/[userId]/detail/index.route.vue', 'users/[userId]/detail/roles.route.vue'])('rejects an immediate child when its parent has no outlet: %s', async (child) => {
    await expect(scan({ 'users/[userId]/detail.route.vue': page, [child]: page })).rejects.toThrow(/detail\.route\.vue/)
  })

  it('does not count outlet text in comments or scripts', async () => {
    await expect(
      scan({
        'users/[userId]/detail.route.vue': '<script setup>const text = `<RouterView />`</script><template><!-- <RouterView /> --><div /></template>',
        'users/[userId]/detail/index.route.vue': page,
      })
    ).rejects.toThrow(/detail\.route\.vue/)
  })

  it('rejects duplicate effective paths when names differ', async () => {
    await expect(
      scan({
        'one.route.vue': '<route>{ "path": "/same", "name": "one" }</route><template><div /></template>',
        'two.route.vue': '<route>{ "path": "/same", "name": "two" }</route><template><div /></template>',
      })
    ).rejects.toThrow(/Duplicate route path/)
  })

  it('rejects duplicate nested and dotted destinations', async () => {
    await expect(
      scan({
        'users/[userId]/detail.route.vue': outlet,
        'users/[userId]/detail/roles/[roleId]/detail.route.vue': page,
        'users/[userId]/detail.roles.[roleId].detail.route.vue': page,
      })
    ).rejects.toThrow(/Duplicate route (?:name|path)/)
  })

  it('accepts separate navigation groups with the same URL prefix', async () => {
    const router = await scan({ 'settings/users.route.vue': page, 'settings/roles.route.vue': page }, [group('accounts', 'settings-users', 'settings'), group('access', 'settings-roles', 'settings')])
    expect(router.resolve({ name: 'settings-users' }).path).toBe('/settings/users')
    expect(router.resolve({ name: 'settings-roles' }).path).toBe('/settings/roles')
  })

  it('rejects a route under the group name when the group specifies a different URL prefix', async () => {
    await expect(scan({ 'settings/users.route.vue': page }, [group('settings', 'settings-users', 'accounts')])).rejects.toThrow(/Expected structure: \/accounts\/<submodule>/)
  })

  it.each(['settings/index.route.vue', 'settings/users/archive.route.vue', 'other/users.route.vue', 'settings/[section].route.vue'])(
    'rejects a module entry for %s at the wrong depth, group, or path',
    async (file) => {
      const entries = [group('settings', 'settings-users')]
      await expect(scan({ [file]: '<route>{ "name": "settings-users" }</route>' + page }, entries)).rejects.toThrow(/Expected structure: \/settings\/<submodule>/)
    }
  )
})
