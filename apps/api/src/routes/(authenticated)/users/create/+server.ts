import { errorEnvelopeSchema, forScope, HttpError, isHttpError } from '@southneuhof/sprindle'
import { and, eq, inArray } from 'drizzle-orm'
import { z } from 'zod/v4'
import { getDb, runInTransaction } from '../../../../db'
import { requirePermission } from '../../../../identity'
import { projectImage } from '../../../../storage/assets'
import { getSignUpAuth } from '../../../auth/auth'
import { roleAssignments, roles } from '../../roles/schema'
import { createUserSchema, users, userSelectSchema } from '../schema'
import type { Scope } from './$types'

const { defineRoute } = forScope<Scope>()

async function requireActiveRoles(roleIds: string[]) {
  const active = await getDb().select({ id: roles.id }).from(roles).where(and(inArray(roles.id, roleIds), eq(roles.active, true)))
  if (active.length !== roleIds.length) throw new HttpError(422, 'roles_required')
}

export const POST = defineRoute({
  input: createUserSchema,
  response: { status: 201, schema: z.object({ data: userSelectSchema }) },
  errors: {
    409: errorEnvelopeSchema.extend({ error: z.enum(['email_exists', 'user_create_failed']) }),
    422: errorEnvelopeSchema.extend({ error: z.enum(['roles_required', 'user_create_failed']) }),
  },
  ...requirePermission('create-users'),
  action: async ({ c, identity, input }) => {
    const { userId: actor } = await identity()
    if ((await getDb().select({ id: users.id }).from(users).where(eq(users.email, input.email)).limit(1))[0]) {
      return c.json({ error: 'email_exists' }, 409)
    }

    let userId: string | undefined
    try {
      await requireActiveRoles(input.roleIds)
      const result = await getSignUpAuth().api.signUpEmail({
        body: { name: input.name, email: input.email, password: input.password },
      })
      userId = result.user?.id
      if (!userId) return c.json({ error: 'user_create_failed' }, 422)
      const [created] = await getDb().select().from(users).where(eq(users.id, userId)).limit(1)
      if (!created) throw new HttpError(422, 'user_create_failed')
      const targetUserId = userId
      await runInTransaction(async () => {
        await requireActiveRoles(input.roleIds)
        await getDb().insert(roleAssignments).values(input.roleIds.map((roleId) => ({
          userId: targetUserId, roleId, active: true, createdByUserId: actor, updatedByUserId: actor,
        })))
      })
      return c.json({ data: userSelectSchema.parse(projectImage(created)) }, 201)
    } catch (error) {
      if (userId) await getDb().delete(users).where(eq(users.id, userId))
      if (isHttpError(error)) throw error
      return c.json({ error: 'user_create_failed' }, 409)
    }
  },
})
