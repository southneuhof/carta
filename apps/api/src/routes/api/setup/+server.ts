import { conflict, defineRoute, errorEnvelopeSchema } from '@southneuhof/sprindle'
import { eq, sql } from 'drizzle-orm'
import { z } from 'zod/v4'
import { runInTransaction } from '../../../db'
import { invalidateIdentityCache } from '../../../identity'
import { roleAssignments } from '../../(authenticated)/roles/schema'
import { users } from '../../(authenticated)/users/schema'
import { getSignUpAuth } from '../../auth/auth'
import { seedAuthorization } from '../../auth/bootstrap'

const setupInput = z.object({
  name: z.string().trim().min(1).max(160),
  email: z.string().trim().email(),
  password: z.string().min(8).max(200),
})

export const POST = defineRoute({
  authorize: [],
  input: setupInput,
  response: z.object({ user: z.object({ id: z.string(), name: z.string(), email: z.string() }) }),
  errors: { 409: errorEnvelopeSchema },
  action: async ({ input }) => {
    const user = await runInTransaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(728194651)`)
      const existing = await tx.select({ id: users.id }).from(users).limit(1)
      if (existing.length > 0) throw conflict('Initial setup is already complete.')

      const roleId = await seedAuthorization()
      const result = await getSignUpAuth().api.signUpEmail({
        body: { name: input.name, email: input.email, password: input.password },
      })
      const userId = result.user?.id
      if (!userId) throw new Error('Administrator creation failed.')
      await tx.update(users).set({ name: input.name, statusCode: 'active' }).where(eq(users.id, userId))
      await tx.insert(roleAssignments)
        .values({ userId, roleId, active: true })
        .onConflictDoUpdate({
          target: [roleAssignments.userId, roleAssignments.roleId],
          set: { active: true, updatedAt: new Date().toISOString() },
        })

      return { id: userId, name: input.name, email: result.user.email ?? input.email }
    })
    invalidateIdentityCache()
    return { user }
  },
})
