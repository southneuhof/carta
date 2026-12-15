import { pathToFileURL } from 'node:url'
import { eq, inArray, sql } from 'drizzle-orm'
import { closeDb, getDb } from '../src/db'
import { authorizationModules, type PermissionCode } from '../src/authorization/catalog'
import { invalidateIdentityCache } from '../src/identity'
import { getSignUpAuth } from '../src/routes/auth/auth'
import { permissions } from '../src/routes/(authenticated)/permissions/permissions.table'
import { rolePermissions, roleAssignments, roles } from '../src/routes/(authenticated)/roles/roles.table'
import { users } from '../src/routes/(authenticated)/users/users.table'

const seedEmail = process.env.CARTA_ADMIN_EMAIL ?? 'admin@example.com'
const seedPassword = process.env.CARTA_ADMIN_PASSWORD ?? 'demo-password'
const catalogPermissions = authorizationModules.flatMap((m) => m.permissions)

export async function seedAuthorization() {
  const db = getDb()
  await db.insert(permissions).values(
    catalogPermissions.map((p) => ({ id: `permission-${p.code}`, permissionCode: p.code, name: p.name, description: p.description, active: p.active })),
  ).onConflictDoUpdate({
    target: permissions.permissionCode,
    set: { name: sql`excluded.name`, description: sql`excluded.description`, active: true },
  })
  await db.insert(roles).values({
    id: 'role-administrator', roleCode: 'administrator', name: 'Administrator', description: 'Full system administration.', active: true,
  }).onConflictDoUpdate({
    target: roles.roleCode,
    set: { name: sql`excluded.name`, description: sql`excluded.description`, active: true },
  })
  const activeCodes = new Set<PermissionCode>(catalogPermissions.map((p) => p.code))
  const rows = await db.select({ id: permissions.id, code: permissions.permissionCode }).from(permissions)
  const staleIds = rows.filter((r) => !activeCodes.has(r.code as PermissionCode)).map((r) => r.id)
  if (staleIds.length) await db.update(permissions).set({ active: false }).where(inArray(permissions.id, staleIds))
  await db.update(rolePermissions).set({ active: false }).where(eq(rolePermissions.roleId, 'role-administrator'))
  await db.insert(rolePermissions).values(
    rows.filter((r) => activeCodes.has(r.code as PermissionCode)).map((r) => ({ roleId: 'role-administrator', permissionId: r.id, active: true })),
  ).onConflictDoUpdate({ target: [rolePermissions.roleId, rolePermissions.permissionId], set: { active: true } })
  invalidateIdentityCache()
}

export async function seedAdministrator(): Promise<string> {
  const db = getDb()
  let [admin] = await db.select({ id: users.id }).from(users).where(eq(users.email, seedEmail)).limit(1)
  if (!admin) {
    const result = await getSignUpAuth().api.signUpEmail({ body: { name: 'Carta Administrator', email: seedEmail, password: seedPassword } })
    if (!result.user?.id) throw new Error('Administrator creation failed.')
    admin = { id: result.user.id }
  }
  await db.update(users).set({ name: 'Carta Administrator', statusCode: 'active' }).where(eq(users.id, admin.id))
  await db.insert(roleAssignments).values({
    id: `system-role-assignment-${admin.id}`, userId: admin.id, roleId: 'role-administrator', active: true,
  }).onConflictDoUpdate({
    target: [roleAssignments.userId, roleAssignments.roleId],
    set: { active: true, updatedAt: new Date().toISOString() },
  })
  return admin.id
}

export async function seedDatabase() {
  await seedAuthorization()
  await seedAdministrator()
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { await seedDatabase() } finally { await closeDb() }
}
