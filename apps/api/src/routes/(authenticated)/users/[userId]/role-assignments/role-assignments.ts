import { and, eq, or, sql } from 'drizzle-orm'
import { z } from 'zod/v4'
import { roleSelectSchema } from '../../../roles/schema'
import { getDb } from '../../../../../db'
import { roleAssignments, roles } from '../../../roles/roles.table'

const roleAssignmentSchema = roleSelectSchema.pick({ id: true, roleCode: true, name: true, description: true, active: true })
  .extend({ assigned: z.boolean() })
export const roleAssignmentsResponse = z.object({ data: z.array(roleAssignmentSchema) })

export async function listRoleAssignments(userId: string) {
  return getDb().select({
    id: roles.id,
    roleCode: roles.roleCode,
    name: roles.name,
    description: roles.description,
    active: roles.active,
    assigned: sql<boolean>`coalesce(${roleAssignments.active}, false)`,
  })
    .from(roles)
    .leftJoin(roleAssignments, and(eq(roleAssignments.roleId, roles.id), eq(roleAssignments.userId, userId)))
    .where(or(eq(roles.active, true), eq(roleAssignments.active, true)))
    .orderBy(roles.roleCode)
}
