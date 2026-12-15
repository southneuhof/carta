import { and, eq, sql } from 'drizzle-orm'
import { forbidden, unauthorized, type RequestArgs } from '@southneuhof/sprindle'
import type { PermissionCode } from './authorization/catalog'
import { getDb } from './db'
import { permissions } from './routes/(authenticated)/permissions/permissions.table'
import { roleAssignments, rolePermissions, roles } from './routes/(authenticated)/roles/roles.table'
import { users } from './routes/(authenticated)/users/users.table'
import type { UserStatusCode } from './routes/(authenticated)/users/schema'

export type OrgIdentity = {
  userId: string
  user: { id: string; name: string; email: string; statusCode: UserStatusCode }
  roleCodes: string[]
  permissions: ReadonlySet<PermissionCode>
}

type IdentityArgs = Pick<RequestArgs, 'c' | 'identity'>
const CACHE_KEY = 'carta:orgIdentity'
const identityCache = new Map<string, { expiresAt: number; value: Promise<OrgIdentity | null> }>()

export const invalidateIdentityCache = (userId?: string) => {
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
  const now = Date.now()
  const cached = identityCache.get(userId)
  if (cached && cached.expiresAt > now) return cached.value
  identityCache.delete(userId)
  if (identityCache.size >= 500) { const oldest = identityCache.keys().next(); if (!oldest.done) identityCache.delete(oldest.value) }
  const value = loadIdentity(userId).catch((error) => { if (identityCache.get(userId)?.value === value) identityCache.delete(userId); throw error })
  identityCache.set(userId, { expiresAt: now + 30_000, value })
  return value
}

export async function orgIdentity(args: IdentityArgs): Promise<OrgIdentity | null> {
  const cached = args.c.get(CACHE_KEY as never) as Promise<OrgIdentity | null> | undefined
  if (cached) return cached
  const pending = (async () => {
    const id = (await args.identity() as { user?: { id?: unknown } } | null)?.user?.id
    return typeof id === 'string' && id ? resolveIdentity(id) : null
  })()
  args.c.set(CACHE_KEY as never, pending as never)
  return pending
}

export async function requireOrgIdentity(args: IdentityArgs): Promise<OrgIdentity> {
  const identity = await orgIdentity(args)
  if (!identity) throw unauthorized()
  return identity
}

export const requirePermission = (code: PermissionCode) => ({
  meta: { permission: code },
  async authorize(args: IdentityArgs) {
    if (!(await requireOrgIdentity(args)).permissions.has(code)) throw forbidden(`Missing permission "${code}".`)
  },
})
