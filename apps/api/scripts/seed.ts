import { pathToFileURL } from 'node:url'
import { eq, notInArray, sql } from 'drizzle-orm'
import { closeDb, getDb } from '../src/db'
import { authorizationModules } from '../src/authorization/catalog'
import { invalidateIdentityCache } from '../src/authorization/identity-cache'
import { getSignUpAuth } from '../src/routes/auth/auth'
import { accounts } from '../src/routes/auth/auth.table'
import { permissions } from '../src/routes/(authenticated)/permissions/permissions.table'
import { rolePermissions, roleAssignments, roles } from '../src/routes/(authenticated)/roles/roles.table'
import { users } from '../src/routes/(authenticated)/users/users.table'

const seedEmail = process.env.CARTA_ADMIN_EMAIL ?? 'admin@example.com'
const seedPassword = process.env.CARTA_ADMIN_PASSWORD ?? 'demo-password'

const PUBLIC_INTAKE_USER_ID = 'public-intake-user'
type CatalogPermission = (typeof authorizationModules)[number]['permissions'][number]
const catalogPermissions = authorizationModules.flatMap<CatalogPermission>((module) => module.permissions)

async function seedPublicIntakeUser() {
  const db = getDb()
  await db.insert(users).values({
    id: PUBLIC_INTAKE_USER_ID,
    name: 'Public Intake',
    email: 'public-intake@system.invalid',
    statusCode: 'non_active',
  }).onConflictDoUpdate({
    target: users.id,
    set: { name: 'Public Intake', email: 'public-intake@system.invalid', statusCode: 'non_active' },
  })
  await db.delete(accounts).where(eq(accounts.userId, PUBLIC_INTAKE_USER_ID))
  await db.delete(roleAssignments).where(eq(roleAssignments.userId, PUBLIC_INTAKE_USER_ID))
}

async function seedAuthorization() {
  const db = getDb()
  const grants = await db
    .insert(permissions)
    .values(
      catalogPermissions.map((permission) => ({
        id: `permission-${permission.code}`,
        permissionCode: permission.code,
        name: permission.name,
        description: permission.description,
        active: permission.active,
      }))
    )
    .onConflictDoUpdate({
      target: permissions.permissionCode,
      set: {
        name: sql`excluded.name`,
        description: sql`excluded.description`,
        active: true,
      },
    })
    .returning({ permissionId: permissions.id })
  await db.update(permissions).set({ active: false })
    .where(notInArray(permissions.permissionCode, catalogPermissions.map(permission => permission.code)))

  const [role] = await db
    .insert(roles)
    .values({
      roleCode: 'administrator',
      name: 'Administrator',
      description: 'Full system administration.',
      active: true,
    })
    .onConflictDoUpdate({
      target: roles.roleCode,
      set: {
        name: sql`excluded.name`,
        description: sql`excluded.description`,
        active: true,
      },
    })
    .returning({ id: roles.id })
  await db.update(rolePermissions).set({ active: false }).where(eq(rolePermissions.roleId, role.id))
  await db.insert(rolePermissions)
    .values(grants.map(({ permissionId }) => ({ roleId: role.id, permissionId, active: true })))
    .onConflictDoUpdate({
      target: [rolePermissions.roleId, rolePermissions.permissionId],
      set: { active: true },
    })
  invalidateIdentityCache()
  return role.id
}

async function seedAdministrator(roleId: string) {
  const db = getDb()
  let admin = (await db.select({ id: users.id }).from(users).where(eq(users.email, seedEmail)).limit(1))[0]
  if (!admin) {
    const result = await getSignUpAuth().api.signUpEmail({
      body: {
        name: 'Carta Administrator',
        email: seedEmail,
        password: seedPassword,
      },
    })
    if (!result.user?.id) throw new Error('Administrator creation failed.')
    admin = { id: result.user.id }
  }
  await db
    .update(users)
    .set({
      name: 'Carta Administrator',
      statusCode: 'active',
    })
    .where(eq(users.id, admin.id))
  await db.insert(roleAssignments)
    .values({ userId: admin.id, roleId, active: true })
    .onConflictDoUpdate({
      target: [roleAssignments.userId, roleAssignments.roleId],
      set: { active: true, updatedAt: new Date().toISOString() },
    })
}

export async function seedDatabase() {
  const roleId = await seedAuthorization()
  await seedPublicIntakeUser()
  await seedAdministrator(roleId)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await seedDatabase().finally(closeDb)
}
