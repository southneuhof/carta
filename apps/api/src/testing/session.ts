import { eq } from 'drizzle-orm'
import { hashPassword } from 'better-auth/crypto'
import { closeDb, getDb } from '../db'
import { getAuth } from '../routes/auth/auth'
import { accounts, sessions } from '../routes/auth/auth.table'
import { permissions } from '../routes/(authenticated)/permissions/permissions.table'
import { rolePermissions, roleAssignments, roles } from '../routes/(authenticated)/roles/roles.table'
import { users } from '../routes/(authenticated)/users/users.table'

export type TestSession = { userId: string; roleId: string; email: string; cookie: string }
export const TEST_PASSWORD = 'test-password'
export const testId = (prefix: string) => `${prefix}-${crypto.randomUUID()}`

const teardowns: Array<() => Promise<void>> = []

export async function createSystemSession(permissionCodes: readonly string[], label = 'test'): Promise<TestSession> {
  const db = getDb()
  const userId = testId(`${label}-user`)
  const roleId = testId(`${label}-role`)
  const email = `${userId}@example.invalid`

  await db.insert(users).values({ id: userId, name: `${label} Test User`, email })
  await db.insert(accounts).values({ id: testId(`${label}-account`), accountId: userId, providerId: 'credential', userId, password: await hashPassword(TEST_PASSWORD) })
  await db.insert(roles).values({ id: roleId, roleCode: testId(`${label}-role-code`), name: `${label} Test Role` })
  for (const code of permissionCodes) {
    await db.insert(permissions).values({ id: testId('permission'), permissionCode: code, name: code }).onConflictDoNothing()
    const [row] = await db.select({ id: permissions.id }).from(permissions).where(eq(permissions.permissionCode, code)).limit(1)
    if (!row) throw new Error(`Permission fixture is missing: ${code}`)
    await db.insert(rolePermissions).values({ roleId, permissionId: row.id })
  }
  await db.insert(roleAssignments).values({ userId, roleId })

  const signedIn = await getAuth().api.signInEmail({ body: { email, password: TEST_PASSWORD }, returnHeaders: true })
  teardowns.push(async () => {
    const conn = getDb()
    await conn.delete(sessions).where(eq(sessions.userId, userId))
    await conn.delete(accounts).where(eq(accounts.userId, userId))
    await conn.delete(roleAssignments).where(eq(roleAssignments.userId, userId))
    await conn.delete(rolePermissions).where(eq(rolePermissions.roleId, roleId))
    await conn.delete(roles).where(eq(roles.id, roleId))
    await conn.delete(users).where(eq(users.id, userId))
  })
  return { userId, roleId, email, cookie: signedIn.headers.get('set-cookie')?.split(';')[0] ?? '' }
}

export async function cleanupSessions(): Promise<void> {
  while (teardowns.length) await teardowns.pop()!()
}

export async function closeTestDb(): Promise<void> {
  await cleanupSessions()
  await closeDb()
}
