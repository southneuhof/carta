import { errorEnvelopeSchema, forScope, HttpError, notFound } from '@southneuhof/sprindle'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod/v4'
import { invalidateIdentityCache } from '../../../../../../authorization/identity-cache'
import { getDb } from '../../../../../../db'
import { requireOrgIdentity, requirePermission } from '../../../../../../identity'
import { roleAssignments, roles } from '../../../../roles/roles.table'
import { listRoleAssignments, roleAssignmentsResponse } from '../role-assignments'
import { users } from '../../../users.table'
import type { Scope, RouteArgs } from './$types'

const { defineRoute } = forScope<Scope>()

const change = (active: boolean) => async (args: RouteArgs) => {
  const { userId, roleId } = args.params
  const { userId: actor } = await requireOrgIdentity(args)
  await getDb().transaction(async (tx) => {
    const [role] = await tx.select({ active: roles.active }).from(roles)
      .innerJoin(users, eq(users.id, userId)).where(eq(roles.id, roleId))
    if (!role) throw notFound()
    if (active && !role.active) throw new HttpError(422, 'role_inactive')

    const update = { active, updatedAt: new Date().toISOString(), updatedByUserId: actor }
    if (active) {
      await tx.insert(roleAssignments).values({ userId, roleId, active, createdByUserId: actor, updatedByUserId: actor })
        .onConflictDoUpdate({
          target: [roleAssignments.userId, roleAssignments.roleId],
          set: update,
          setWhere: eq(roleAssignments.active, false),
        })
    } else {
      await tx.update(roleAssignments).set(update).where(and(
        eq(roleAssignments.userId, userId), eq(roleAssignments.roleId, roleId), eq(roleAssignments.active, true),
      ))
    }
  })
  invalidateIdentityCache(userId)
  return { data: await listRoleAssignments(userId) }
}

export const PUT = defineRoute({
  ...requirePermission('create-role-assignments'),
  response: roleAssignmentsResponse,
  errors: { 422: errorEnvelopeSchema.extend({ error: z.literal('role_inactive') }) },
  action: change(true),
})
export const DELETE = defineRoute({
  ...requirePermission('delete-role-assignments'),
  response: roleAssignmentsResponse,
  action: change(false),
})
