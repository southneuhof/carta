import { eq, notInArray, sql } from 'drizzle-orm'
import { getDb } from '../../db'
import { invalidateIdentityCache, permissionCatalog } from '../../identity'
import { permissions } from '../(authenticated)/permissions/schema'
import { rolePermissions, roles } from '../(authenticated)/roles/schema'

export async function seedAuthorization() {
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
