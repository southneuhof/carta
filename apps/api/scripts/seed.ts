import { pathToFileURL } from 'node:url'
import { eq, notInArray, sql } from 'drizzle-orm'
import { closeDb, getDb } from '../src/db'
import { invalidateIdentityCache, permissionCatalog } from '../src/identity'
import { getSignUpAuth } from '../src/routes/auth/auth'
import { permissions } from '../src/routes/(authenticated)/permissions/schema'
import { roleAssignments, rolePermissions, roles } from '../src/routes/(authenticated)/roles/schema'
import { users } from '../src/routes/(authenticated)/users/schema'
import { assertConnectedE2eTarget } from './e2e-target'

const seedEmail = process.env.CARTA_ADMIN_EMAIL ?? 'admin@example.com'
const seedPassword = process.env.CARTA_ADMIN_PASSWORD ?? 'demo-password'

async function seedAuthorization() {
  const db = getDb()
  const grants = await db
    .insert(permissions)
    .values(permissionCatalog.map(([code, name, description]) => ({
      id: `permission-${code}`,
      permissionCode: code,
      name,
      description,
      active: true,
    })))
    .onConflictDoUpdate({
      target: permissions.permissionCode,
      set: { name: sql`excluded.name`, description: sql`excluded.description`, active: true },
    })
    .returning({ permissionId: permissions.id })
  await db.update(permissions).set({ active: false })
    .where(notInArray(permissions.permissionCode, permissionCatalog.map(([code]) => code)))

  const [role] = await db
    .insert(roles)
    .values({ roleCode: 'administrator', name: 'Administrator', description: 'Full system administration.', active: true })
    .onConflictDoUpdate({
      target: roles.roleCode,
      set: { name: sql`excluded.name`, description: sql`excluded.description`, active: true },
    })
    .returning({ id: roles.id })
  await db.update(rolePermissions).set({ active: false }).where(eq(rolePermissions.roleId, role.id))
  await db.insert(rolePermissions)
    .values(grants.map(({ permissionId }) => ({ roleId: role.id, permissionId, active: true })))
    .onConflictDoUpdate({ target: [rolePermissions.roleId, rolePermissions.permissionId], set: { active: true } })
  invalidateIdentityCache()
  return role.id
}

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
