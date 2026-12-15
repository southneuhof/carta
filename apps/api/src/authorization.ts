import { and, eq, sql } from 'drizzle-orm'
import type { PermissionCode } from './authorization/catalog'
import { cachedIdentity } from './authorization/identity-cache'
import { getDb } from './db'
import { permissions } from './routes/(authenticated)/permissions/permissions.table'
import {
  roleAssignments,
  roles,
  rolePermissions,
} from './routes/(authenticated)/roles/roles.table'
import { users } from './routes/(authenticated)/users/users.table'
import type { UserStatusCode } from './routes/(authenticated)/users/schema'

export type OrgIdentity = {
  userId: string
  user: {
    id: string
    name: string
    email: string
    statusCode: UserStatusCode
  }
  roleCodes: string[]
  permissions: ReadonlySet<PermissionCode>
}

async function loadIdentity(userId: string): Promise<OrgIdentity | null> {
  const [row] = await getDb()
    .select({
      user: { id: users.id, name: users.name, email: users.email, statusCode: users.statusCode },
      roleCodes: sql<string[]>`array_remove(array_agg(distinct ${roles.roleCode}), null)`,
      permissions: sql<PermissionCode[]>`array_remove(array_agg(distinct ${permissions.permissionCode}), null)`,
    })
    .from(users)
    .leftJoin(roleAssignments, and(eq(roleAssignments.userId, users.id), eq(roleAssignments.active, true)))
    .leftJoin(roles, and(eq(roles.id, roleAssignments.roleId), eq(roles.active, true)))
    .leftJoin(rolePermissions, and(eq(rolePermissions.roleId, roles.id), eq(rolePermissions.active, true)))
    .leftJoin(permissions, and(eq(permissions.id, rolePermissions.permissionId), eq(permissions.active, true)))
    .where(and(eq(users.id, userId), eq(users.statusCode, 'active')))
    .groupBy(users.id)
  return row ? { ...row, userId, permissions: new Set(row.permissions) } : null
}

export function resolveIdentity(userId: string) {
  return cachedIdentity(userId, loadIdentity)
}
