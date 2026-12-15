import { errorEnvelopeSchema, forScope, HttpError, notFound } from '@southneuhof/sprindle'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod/v4'
import { getDb } from '../../../../../../db'
import { invalidateIdentityCache, requireOrgIdentity, requirePermission } from '../../../../../../identity'
import { permissions } from '../../../../permissions/permissions.table'
import { rolePermissionSchema } from '../../../schema'
import { rolePermissions, roles } from '../../../roles.table'
import type { Scope, RouteArgs } from './$types'

const { defineRoute } = forScope<Scope>()

const change = (active: boolean) => async (args: RouteArgs) => {
  const { roleId, permissionId } = args.params
  const { userId: actorUserId } = await requireOrgIdentity(args)
  await getDb().transaction(async (tx) => {
    const [[foundRole], [foundPermission]] = await Promise.all([
      tx.select({ id: roles.id }).from(roles).where(eq(roles.id, roleId)).limit(1),
      tx.select({ id: permissions.id, active: permissions.active }).from(permissions).where(eq(permissions.id, permissionId)).limit(1),
    ])
    if (!foundRole || !foundPermission) throw notFound()
    if (active && !foundPermission.active) throw new HttpError(422, 'permission_inactive')
    const now = new Date().toISOString()
    if (active) {
      await tx.insert(rolePermissions).values({ roleId, permissionId, active: true, createdByUserId: actorUserId, updatedByUserId: actorUserId })
        .onConflictDoUpdate({ target: [rolePermissions.roleId, rolePermissions.permissionId], set: { active: true, updatedAt: now, updatedByUserId: actorUserId } })
    } else {
      await tx.update(rolePermissions).set({ active: false, updatedAt: now, updatedByUserId: actorUserId })
        .where(and(eq(rolePermissions.roleId, roleId), eq(rolePermissions.permissionId, permissionId), eq(rolePermissions.active, true)))
    }
  })
  invalidateIdentityCache()
  const [row] = await getDb()
    .select({ id: permissions.id, permissionCode: permissions.permissionCode, name: permissions.name, description: permissions.description, assigned: rolePermissions.active })
    .from(permissions)
    .leftJoin(rolePermissions, and(eq(rolePermissions.permissionId, permissions.id), eq(rolePermissions.roleId, roleId)))
    .where(eq(permissions.id, permissionId))
    .limit(1)
  if (!row) throw notFound()
  return { data: { ...row, assigned: row.assigned === true } }
}

const response = z.object({ data: rolePermissionSchema })
export const PUT = defineRoute({
  ...requirePermission('create-role-permissions'), response,
  errors: { 422: errorEnvelopeSchema.extend({ error: z.literal('permission_inactive') }) }, action: change(true),
})
export const DELETE = defineRoute({ ...requirePermission('delete-role-permissions'), response, action: change(false) })
