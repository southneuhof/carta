import type { ResourceOperation, ResourceRouteRequirement } from '@southneuhof/loom'
import type { RouteMap } from 'vue-router'
import { permission } from './api/permissions'

const route = <N extends keyof RouteMap>(name: N, permission: string) => ({ route: { name }, permission })

const recordRoute = <N extends keyof RouteMap, P extends RouteMap[N]['paramsRaw']>(name: N, permission: string, params: (id: string) => P) => ({
  route: { name, params },
  permission,
})

export const userRoutes = {
  list: route('settings-users', permission('GET', '/users/list')),
  create: route('settings-users-create', permission('POST', '/users/create')),
  detail: recordRoute('settings-users-detail', permission('GET', '/users/detail/{id}'), (id) => ({ userId: id })),
  update: recordRoute('settings-users-edit', permission('PATCH', '/users/update/{id}'), (id) => ({ userId: id })),
} as const

export const roleRoutes = {
  list: route('settings-roles', permission('GET', '/roles/list')),
  create: route('settings-roles-create', permission('POST', '/roles/create')),
  detail: recordRoute('settings-roles-detail', permission('GET', '/roles/detail/{id}'), (id) => ({ roleId: id })),
  update: recordRoute('settings-roles-edit', permission('PATCH', '/roles/update/{id}'), (id) => ({ roleId: id })),
} as const

export const permissionRoutes = {
  list: route('settings-permissions', permission('GET', '/permissions/list')),
  detail: recordRoute('settings-permissions-detail', permission('GET', '/permissions/detail/{id}'), (id) => ({ permissionId: id })),
} as const

export const listRolePermissions = permission('GET', '/roles/{roleId}/permissions')
export const listRoleAssignments = permission('GET', '/users/{userId}/role-assignments')

type RoutePolicies = Partial<Record<ResourceOperation, { route: { name: string }; permission: string }>>
const resources: Record<string, RoutePolicies> = { users: userRoutes, roles: roleRoutes, permissions: permissionRoutes }
export const routeAccess: ResourceRouteRequirement[] = Object.entries(resources).flatMap(([resourceKey, operations]) =>
  Object.entries(operations).map(([operation, { route, permission }]) => ({ name: route.name, resourceKey, operation, permissions: [permission] }))
)
