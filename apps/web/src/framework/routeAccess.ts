import type { ResourceOperation, ResourceRoute, ResourceRouteRequirement } from '@southneuhof/loom'
import { operationPermissions } from '../api/meta'

type PermissionKey = keyof typeof operationPermissions
export type PermissionMethod = PermissionKey extends `${infer Method} ${string}` ? Method : never
export type PermissionPath<M extends PermissionMethod, P extends string> = P & (`${M} ${P}` extends PermissionKey ? P : never)

export function permission<M extends PermissionMethod, P extends string>(method: M, path: PermissionPath<M, P>): (typeof operationPermissions)[`${M} ${P}` & PermissionKey] {
  return operationPermissions[`${method} ${path}` as `${M} ${P}` & PermissionKey]
}

function routeOperation<M extends PermissionMethod, P extends string, const R extends ResourceRoute<string>>(method: M, path: PermissionPath<M, P>, route: R) {
  return { method, path, access: { route, permission: permission<M, P>(method, path) } }
}

export const userRoutes = {
  list: routeOperation('GET', '/users/list', { name: 'settings-users' }),
  create: routeOperation('POST', '/users/create', { name: 'settings-users-create' }),
  detail: routeOperation('GET', '/users/detail/{id}', { name: 'settings-users-detail', params: (id) => ({ userId: id }) }),
  update: routeOperation('PATCH', '/users/update/{id}', { name: 'settings-users-edit', params: (id) => ({ userId: id }) }),
}

export const roleRoutes = {
  list: routeOperation('GET', '/roles/list', { name: 'settings-roles' }),
  create: routeOperation('POST', '/roles/create', { name: 'settings-roles-create' }),
  detail: routeOperation('GET', '/roles/detail/{id}', { name: 'settings-roles-detail', params: (id) => ({ roleId: id }) }),
  update: routeOperation('PATCH', '/roles/update/{id}', { name: 'settings-roles-edit', params: (id) => ({ roleId: id }) }),
}

export const permissionRoutes = {
  list: routeOperation('GET', '/permissions/list', { name: 'settings-permissions' }),
  detail: routeOperation('GET', '/permissions/detail/{id}', { name: 'settings-permissions-detail', params: (id) => ({ permissionId: id }) }),
}

export const rolePermissionPath = '/roles/{roleId}/permissions'
export const roleAssignmentPath = '/users/{userId}/role-assignments'
export const listRolePermissions = permission('GET', rolePermissionPath)
export const listRoleAssignments = permission('GET', roleAssignmentPath)

type RoutePolicies = Partial<Record<ResourceOperation, { access: { route: { name: string }; permission: string } }>>
const resources: Record<string, RoutePolicies> = { users: userRoutes, roles: roleRoutes, permissions: permissionRoutes }
export const routeAccess: ResourceRouteRequirement[] = Object.entries(resources).flatMap(([resourceKey, operations]) =>
  Object.entries(operations).map(([operation, { access }]) => ({ name: access.route.name, resourceKey, operation, permissions: [access.permission] }))
)
