import { list, listMetaSchema } from '@southneuhof/sprindle'
import { eq } from 'drizzle-orm'
import { z } from 'zod/v4'
import { requireLookup } from '../../../../identity'
import { roles, roleSelectSchema } from '../schema'

const roleOptionSchema = roleSelectSchema.pick({ id: true, roleCode: true, name: true })

export const GET = list({
  ...requireLookup(),
  query: { defaultSort: 'name', defaultOrder: 'asc' },
  response: z.object({ data: z.array(roleOptionSchema), meta: listMetaSchema }),
  before: () => ({ where: eq(roles.active, true) }),
})
