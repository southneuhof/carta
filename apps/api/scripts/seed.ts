import { pathToFileURL } from 'node:url'
import { eq } from 'drizzle-orm'
import { closeDb, getDb } from '../src/db'
import { getSignUpAuth } from '../src/routes/auth/auth'
import { seedAuthorization } from '../src/routes/auth/bootstrap'
import { roleAssignments } from '../src/routes/(authenticated)/roles/schema'
import { users } from '../src/routes/(authenticated)/users/schema'
import { assertConnectedE2eTarget } from './e2e-target'

const seedEmail = process.env.CARTA_ADMIN_EMAIL ?? 'admin@example.com'
const seedPassword = process.env.CARTA_ADMIN_PASSWORD ?? 'demo-password'

async function seedAdministrator(roleId: string) {
  const db = getDb()
  let admin = (await db.select({ id: users.id }).from(users).where(eq(users.email, seedEmail)).limit(1))[0]
  if (!admin) {
    const result = await getSignUpAuth().api.signUpEmail({
      body: { name: 'Carta Administrator', email: seedEmail, password: seedPassword },
    })
    if (!result.user?.id) throw new Error('Administrator creation failed.')
    admin = { id: result.user.id }
  }
  await db.update(users).set({ name: 'Carta Administrator', statusCode: 'active' }).where(eq(users.id, admin.id))
  await db.insert(roleAssignments)
    .values({ userId: admin.id, roleId, active: true })
    .onConflictDoUpdate({
      target: [roleAssignments.userId, roleAssignments.roleId],
      set: { active: true, updatedAt: new Date().toISOString() },
    })
}

export async function seedDatabase(e2e = false) {
  if (e2e) await assertConnectedE2eTarget()
  const roleId = await seedAuthorization()
  await seedAdministrator(roleId)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await seedDatabase(process.argv.includes('--e2e')).finally(closeDb)
}
