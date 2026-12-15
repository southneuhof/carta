import { errorEnvelopeSchema, forScope, HttpError, notFound } from '@southneuhof/sprindle'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod/v4'
import { getDb } from '../../../../../../db'
import { invalidateIdentityCache, requireOrgIdentity, requirePermission } from '../../../../../../identity'
import { roleAssignments, roles } from '../../../../roles/roles.table'
import { listRoleAssignments, roleAssignmentsResponse } from '../role-assignments'
import { users } from '../../../users.table'
import type { Scope, RouteArgs } from './$types'

const { defineRoute } = forScope<Scope>()

const change = (active: boolean) => async (args: RouteArgs) => {
  const { userId, roleId } = args.params
  const { userId: actorUserId } = await requireOrgIdentity(args)
  await getDb().transaction(async (tx) => {
    const [[foundUser], [foundRole]] = await Promise.all([
      tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).limit(1),
      tx.select({ id: roles.id, active: roles.active }).from(roles).where(eq(roles.id, roleId)).limit(1),
    ])
    if (!foundUser || !foundRole) throw notFound()
    if (active && !foundRole.active) throw new HttpError(422, 'role_inactive')
    const now = new Date().toISOString()
    if (active) {
      await tx.insert(roleAssignments).values({ userId, roleId, active: true, createdByUserId: actorUserId, updatedByUserId: actorUserId })
        .onConflictDoUpdate({ target: [roleAssignments.userId, roleAssignments.roleId], set: { active: true, updatedAt: now, updatedByUserId: actorUserId } })
    } else {
      await tx.update(roleAssignments).set({ active: false, updatedAt: now, updatedByUserId: actorUserId })
        .where(and(eq(roleAssignments.userId, userId), eq(roleAssignments.roleId, roleId), eq(roleAssignments.active, true)))
    }
  })
  invalidateIdentityCache(userId)
  return { data: await listRoleAssignments(userId) }
}

export const PUT = defineRoute({
  ...requirePermission('create-role-assignments'), response: roleAssignmentsResponse,
  errors: { 422: errorEnvelopeSchema.extend({ error: z.literal('role_inactive') }) }, action: change(true),
})
export const DELETE = defineRoute({ ...requirePermission('delete-role-assignments'), response: roleAssignmentsResponse, action: change(false) })
