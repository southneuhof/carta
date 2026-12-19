import { forScope } from '@southneuhof/sprindle'
import { z } from 'zod/v4'
import { userStatusCodeSchema } from '../users/schema'
import type { Scope } from './$types'

const { defineRoute } = forScope<Scope>()

export const GET = defineRoute({
  response: z.object({
    data: z.object({
      userId: z.string(),
      user: z.object({ id: z.string(), name: z.string(), email: z.string(), statusCode: userStatusCodeSchema }),
      roleCodes: z.array(z.string()),
      permissions: z.array(z.string()),
    }),
  }),
  action: async ({ identity }) => {
    const actor = await identity()
    return { data: { ...actor, permissions: [...actor.permissions] } }
  },
})
