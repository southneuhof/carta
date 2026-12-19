import { and, eq, sql } from 'drizzle-orm'
import { forbidden, unauthorized, type RequestArgs } from '@southneuhof/sprindle'
import { getDb, hasRequestDb } from './db'
import { permissions } from './routes/(authenticated)/permissions/schema'
import { roleAssignments, rolePermissions, roles } from './routes/(authenticated)/roles/schema'
import { users, type UserStatusCode } from './routes/(authenticated)/users/schema'

export const permissionCatalog = [
  ['view-users', 'View Users', 'View user accounts.'],
  ['list-users', 'List Users', 'List user accounts.'],
  ['detail-users', 'Detail Users', 'View a user account.'],
  ['create-users', 'Create Users', 'Create user accounts.'],
  ['update-users', 'Update Users', 'Update user accounts.'],
  ['view-roles', 'View Roles', 'View roles.'],
  ['list-roles', 'List Roles', 'List roles.'],
  ['detail-roles', 'Detail Roles', 'View a role.'],
  ['create-roles', 'Create Roles', 'Create roles.'],
  ['update-roles', 'Update Roles', 'Update roles.'],
  ['delete-roles', 'Delete Roles', 'Delete roles.'],
  ['view-permissions', 'View Permissions', 'View permissions.'],
  ['list-permissions', 'List Permissions', 'List permissions.'],
  ['detail-permissions', 'Detail Permissions', 'View a permission.'],
  ['list-role-permissions', 'List Role Permissions', "List a role's permissions."],
  ['create-role-permissions', 'Grant Role Permission', 'Grant a permission to a role.'],
  ['delete-role-permissions', 'Revoke Role Permission', 'Revoke a permission from a role.'],
  ['list-role-assignments', 'List Role Assignments', "List a user's roles."],
  ['create-role-assignments', 'Assign Role', 'Assign a role to a user.'],
  ['delete-role-assignments', 'Unassign Role', 'Remove a role from a user.'],
] as const

export type PermissionCode = (typeof permissionCatalog)[number][0]

export type OrgIdentity = {
  userId: string
  user: { id: string; name: string; email: string; statusCode: UserStatusCode }
  roleCodes: string[]
  permissions: ReadonlySet<PermissionCode>
}

type SessionLike = { user?: { id?: unknown } }
type IdentityArgs = Pick<RequestArgs, 'identity'>

const identityCache = new Map<string, { expiresAt: number; value: Promise<OrgIdentity | null> }>()

export function invalidateIdentityCache(userId?: string) {
  if (userId === undefined) identityCache.clear()
  else identityCache.delete(userId)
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

export function resolveIdentity(userId: string): Promise<OrgIdentity | null> {
  if (hasRequestDb()) return loadIdentity(userId)
  const now = Date.now()
  const cached = identityCache.get(userId)
  if (cached && cached.expiresAt > now) return cached.value
  identityCache.delete(userId)
  if (identityCache.size >= 500) {
    const oldest = identityCache.keys().next()
    if (!oldest.done) identityCache.delete(oldest.value)
  }
  const value = loadIdentity(userId).catch((error) => {
    if (identityCache.get(userId)?.value === value) identityCache.delete(userId)
    throw error
  })
  identityCache.set(userId, { expiresAt: now + 30_000, value })
  return value
}

function isOrgIdentity(value: unknown): value is OrgIdentity {
  return typeof value === 'object' && value !== null && 'userId' in value && 'permissions' in value
}

async function loadOrgIdentity(args: IdentityArgs): Promise<OrgIdentity | null> {
  const current = await args.identity()
  if (isOrgIdentity(current)) return current
  const id = (current as SessionLike | null)?.user?.id
  return typeof id === 'string' && id ? resolveIdentity(id) : null
}

export async function requireOrgIdentity(args: IdentityArgs): Promise<OrgIdentity> {
  const identity = await loadOrgIdentity(args)
  if (!identity) throw unauthorized()
  return identity
}

export function requirePermission(code: PermissionCode) {
  return {
    meta: { permission: code },
    async authorize(args: IdentityArgs) {
      const identity = await requireOrgIdentity(args)
      if (!identity.permissions.has(code)) throw forbidden(`Missing permission "${code}".`)
    },
  }
}

export function requireAnyPermission(...codes: [PermissionCode, ...PermissionCode[]]) {
  return {
    meta: { permission: codes[0] },
    async authorize(args: IdentityArgs) {
      const identity = await requireOrgIdentity(args)
      if (!codes.some((code) => identity.permissions.has(code))) {
        throw forbidden(`Missing permission (${codes.join(' or ')}).`)
      }
    },
  }
}

export function requireLookup() {
  return {
    async authorize(args: IdentityArgs) {
      await requireOrgIdentity(args)
    },
  }
}
