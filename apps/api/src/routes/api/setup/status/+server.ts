import { defineRoute } from '@southneuhof/sprindle'
import { z } from 'zod/v4'
import { getDb } from '../../../../db'
import { users } from '../../../(authenticated)/users/schema'

export const GET = defineRoute({
  authorize: [],
  response: z.object({ needsSetup: z.boolean() }),
  action: async () => {
    const rows = await getDb().select({ id: users.id }).from(users).limit(1)
    return { needsSetup: rows.length === 0 }
  },
})
