import { errorEnvelopeSchema, forScope } from '@southneuhof/sprindle'
import { eq } from 'drizzle-orm'
import { z } from 'zod/v4'
import { getDb, transactional } from '../../../../../../db'
import { invalidateIdentityCache, requirePermission } from '../../../../../../identity'
import { listRoleAssignments, roleAssignmentsResponse, toggleMapping } from '../../../../roles/mapping'
import { roles } from '../../../../roles/schema'
import { users } from '../../../schema'
import type { Scope, RouteArgs } from './$types'

const { defineRoute } = forScope<Scope>()

const change = (active: boolean) => async ({ identity, params }: RouteArgs) => {
  const { userId, roleId } = params
  const { userId: actor } = await identity()
  await toggleMapping({
    active,
    actor,
    inactiveError: 'role_inactive',
    target: { kind: 'assignment', userId, roleId },
    load: async () => (await getDb().select({ active: roles.active }).from(roles)
      .innerJoin(users, eq(users.id, userId)).where(eq(roles.id, roleId)))[0],
  })
  return { data: await listRoleAssignments(userId) }
}

const after = ({ params }: RouteArgs) => { invalidateIdentityCache(params.userId) }

export const PUT = defineRoute({
  ...requirePermission('create-role-assignments'),
  ...transactional(),
  response: roleAssignmentsResponse,
  errors: { 422: errorEnvelopeSchema.extend({ error: z.literal('role_inactive') }) },
  action: change(true),
  after,
})

export const DELETE = defineRoute({
  ...requirePermission('delete-role-assignments'),
  ...transactional(),
  response: roleAssignmentsResponse,
  action: change(false),
  after,
})
