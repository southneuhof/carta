import { errorEnvelopeSchema, forScope, HttpError, notFound } from '@southneuhof/sprindle'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod/v4'
import { invalidateIdentityCache } from '../../../../../../authorization/identity-cache'
import { getDb } from '../../../../../../db'
import { requireOrgIdentity, requirePermission } from '../../../../../../identity'
import { permissions } from '../../../../permissions/permissions.table'
import { rolePermissionSchema } from '../../../schema'
import { rolePermissions, roles } from '../../../roles.table'
import type { Scope, RouteArgs } from './$types'

const { defineRoute } = forScope<Scope>()

const change = (active: boolean) => async (args: RouteArgs) => {
  const { roleId, permissionId } = args.params
  const { userId: actor } = await requireOrgIdentity(args)
  const data = await getDb().transaction(async (tx) => {
    const [permission] = await tx.select({
      id: permissions.id,
      permissionCode: permissions.permissionCode,
      name: permissions.name,
      description: permissions.description,
      active: permissions.active,
    }).from(permissions).innerJoin(roles, eq(roles.id, roleId)).where(eq(permissions.id, permissionId))
    if (!permission) throw notFound()
    if (active && !permission.active) throw new HttpError(422, 'permission_inactive')

    const update = { active, updatedAt: new Date().toISOString(), updatedByUserId: actor }
    if (active) {
      await tx.insert(rolePermissions).values({ roleId, permissionId, active, createdByUserId: actor, updatedByUserId: actor })
        .onConflictDoUpdate({
          target: [rolePermissions.roleId, rolePermissions.permissionId],
          set: update,
          setWhere: eq(rolePermissions.active, false),
        })
    } else {
      await tx.update(rolePermissions).set(update).where(and(
        eq(rolePermissions.roleId, roleId), eq(rolePermissions.permissionId, permissionId), eq(rolePermissions.active, true),
      ))
    }
    const { id, permissionCode, name, description } = permission
    return { id, permissionCode, name, description, assigned: active }
  })
  invalidateIdentityCache()
  return { data }
}

const response = z.object({ data: rolePermissionSchema })

export const PUT = defineRoute({
  ...requirePermission('create-role-permissions'),
  response,
  errors: { 422: errorEnvelopeSchema.extend({ error: z.literal('permission_inactive') }) },
  action: change(true),
})
export const DELETE = defineRoute({ ...requirePermission('delete-role-permissions'), response, action: change(false) })
