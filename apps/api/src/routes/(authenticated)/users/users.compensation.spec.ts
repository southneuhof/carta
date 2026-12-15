import { afterAll, describe, expect, it, vi } from 'vitest'

const testState = vi.hoisted(() => ({ roleId: undefined as string | undefined, userId: undefined as string | undefined }))

vi.mock('../../auth/auth', async () => {
  const actual = await vi.importActual<typeof import('../../auth/auth')>('../../auth/auth')
  return {
    ...actual,
    getSignUpAuth: () => {
      const auth = actual.getSignUpAuth()
      return {
        ...auth,
        api: {
          ...auth.api,
          signUpEmail: async (...args: Parameters<typeof auth.api.signUpEmail>) => {
            const result = await auth.api.signUpEmail(...args)
            testState.userId = result.user?.id
            if (testState.roleId) await getDb().update(roles).set({ active: false }).where(eq(roles.id, testState.roleId))
            return result
          },
        },
      }
    },
  }
})

import { eq } from 'drizzle-orm'
import { app } from '../../../app'
import { getDb } from '../../../db'
import { closeTestDb, createSystemSession, testId } from '../../../testing/session'
import { roles, roleAssignments } from '../roles/roles.table'
import { accounts, sessions } from '../../auth/auth.table'
import { users } from './users.table'

describe('user creation compensation', () => {
  const createdRoleIds: string[] = []
  afterAll(async () => {
    for (const id of createdRoleIds) await getDb().delete(roles).where(eq(roles.id, id))
    await closeTestDb()
  })

  it('removes all Better Auth and assignment rows after a post-create role failure', async () => {
    const session = await createSystemSession(['create-users'], 'compensation')
    const db = getDb()
    const roleId = testId('target-role')
    createdRoleIds.push(roleId)
    testState.roleId = roleId
    await db.insert(roles).values({ id: roleId, roleCode: testId('target-role-code'), name: 'Target Role' })

    const response = await app.request('/users/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: session.cookie },
      body: JSON.stringify({ name: 'Created Then Removed', email: `${testId('created')}@example.invalid`, password: 'password-123', roleIds: [roleId] }),
    })
    expect(response.status).toBe(422)
    expect((await response.json()).error).toBe('roles_required')
    const createdUserId = testState.userId
    if (!createdUserId) throw new Error('The compensation test did not receive the created user ID.')
    expect(await db.select({ id: users.id }).from(users).where(eq(users.id, createdUserId))).toHaveLength(0)
    expect(await db.select({ id: accounts.id }).from(accounts).where(eq(accounts.userId, createdUserId))).toHaveLength(0)
    expect(await db.select({ id: sessions.id }).from(sessions).where(eq(sessions.userId, createdUserId))).toHaveLength(0)
    expect(await db.select({ roleId: roleAssignments.roleId }).from(roleAssignments).where(eq(roleAssignments.userId, createdUserId))).toHaveLength(0)
  })
})
