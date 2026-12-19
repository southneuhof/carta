import { update } from '@southneuhof/sprindle'
import { and, eq, type SQL } from 'drizzle-orm'
import { getDb, transactional } from '../../../../../db'
import { invalidateIdentityCache, requirePermission } from '../../../../../identity'
import { sessions } from '../../../../auth/schema'
import { users } from '../../schema'
import type { Scope } from './$types'

export const PATCH = update<Scope>({
  ...requirePermission('update-users'),
  ...transactional(),
  run: async ({ state }) => {
    const { id, input, values } = state
    const where = and(eq(users.id, id), ...state.where as SQL[])
    const db = getDb()
    const [found] = await db.select({ statusCode: users.statusCode }).from(users).where(where).limit(1).for('update')
    if (!found) return undefined
    const [saved] = await db.update(users).set({ ...input, ...values }).where(where).returning()
    if (saved && found.statusCode === 'active' && saved.statusCode !== 'active') {
      await db.delete(sessions).where(eq(sessions.userId, id))
    }
    return saved
  },
  after: ({ state }) => {
    invalidateIdentityCache(state.id)
  },
})
