import { defineRoute, errorEnvelopeSchema, HttpError, isHttpError } from '@southneuhof/sprindle'
import { eq, inArray } from 'drizzle-orm'
import { z } from 'zod/v4'
import { getDb } from '../../../../db'
import { requireOrgIdentity, requirePermission } from '../../../../identity'
import { getSignUpAuth } from '../../../auth/auth'
import { projectImage } from '../../../../storage/assets'
import { roleAssignments, roles } from '../../roles/roles.table'
import { createUserSchema, userSelectSchema } from '../schema'
import { users } from '../users.table'

async function assertActiveRoles(conn: Pick<ReturnType<typeof getDb>, 'select'>, roleIds: string[]) {
  const unique = [...new Set(roleIds)]
  if (!unique.length || unique.length !== roleIds.length) throw new HttpError(422, 'roles_required')
  const found = await conn.select({ id: roles.id, active: roles.active }).from(roles).where(inArray(roles.id, unique))
  if (found.length !== unique.length || found.some((row) => !row.active)) throw new HttpError(422, 'roles_required')
  return unique
}

export const POST = defineRoute({
  input: createUserSchema,
  response: { status: 201, schema: z.object({ data: userSelectSchema }) },
  errors: {
    409: errorEnvelopeSchema.extend({ error: z.enum(['email_exists', 'user_create_failed']) }),
    422: errorEnvelopeSchema.extend({ error: z.enum(['roles_required', 'user_create_failed']) }),
  },
  ...requirePermission('create-users'),
  action: async (args) => {
    const { c, input } = args
    const { userId: actorUserId } = await requireOrgIdentity(args)
    if ((await getDb().select({ id: users.id }).from(users).where(eq(users.email, input.email)).limit(1))[0]) return c.json({ error: 'email_exists' }, 409)
    let userId: string | undefined
    try {
      await assertActiveRoles(getDb(), input.roleIds)
      userId = (await getSignUpAuth().api.signUpEmail({ body: { name: input.name, email: input.email, password: input.password } })).user?.id
      if (!userId) return c.json({ error: 'user_create_failed' }, 422)
      const [updated] = await getDb().select().from(users).where(eq(users.id, userId)).limit(1)
      if (!updated) throw new HttpError(422, 'user_create_failed')
      await getDb().transaction(async (tx) => {
        const uniqueRoleIds = await assertActiveRoles(tx, input.roleIds)
        await tx.insert(roleAssignments).values(uniqueRoleIds.map((roleId) => ({
          userId: userId!, roleId, active: true, createdByUserId: actorUserId, updatedByUserId: actorUserId,
        })))
      })
      return c.json({ data: userSelectSchema.parse(projectImage(updated)) }, 201)
    } catch (error) {
      if (userId) await getDb().delete(users).where(eq(users.id, userId))
      if (isHttpError(error)) throw error
      return c.json({ error: 'user_create_failed' }, 409)
    }
  },
})
