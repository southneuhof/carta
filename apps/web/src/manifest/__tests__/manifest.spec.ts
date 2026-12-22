import { describe, expect, it } from 'vitest'
import { activeNavigationEntry, visibleNavigation } from '..'

describe('navigation entrypoints', () => {
  it('matches entrypoint subtrees at segment boundaries', () => {
    const paths: Record<string, string> = { 'settings-users': '/settings/users', 'settings-roles': '/settings/roles', 'settings-permissions': '/settings/permissions' }
    const resolve = (to: { name: string }) => ({ path: paths[to.name] ?? '/' })
    const modules = visibleNavigation(() => true)

    expect(activeNavigationEntry('/settings/roles/7/detail', resolve, modules)?.module.name).toBe('settings')
    expect(activeNavigationEntry('/settings/users/7/detail', resolve, modules)?.entry.name).toBe('settings-users')
    expect(activeNavigationEntry('/settings/users-archived', resolve, modules)).toBeUndefined()
  })

  it('shows only granted settings routes', () => {
    const routeNames = (can: (permission: string | null) => boolean) => visibleNavigation(can).flatMap((module) => module.routes.map((entry) => entry.name))

    expect(routeNames(() => false)).toEqual([])
    expect(routeNames((permission) => permission === 'list-users')).toEqual(['settings-users'])
  })
})
