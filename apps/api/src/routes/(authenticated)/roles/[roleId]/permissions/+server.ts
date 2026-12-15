import { forScope, listMetaSchema, listQuery, notFound } from '@southneuhof/sprindle'
import { and, asc, count, desc, eq, ilike, or, sql } from 'drizzle-orm'
import { z } from 'zod/v4'
import { getDb } from '../../../../../db'
import { requirePermission } from '../../../../../identity'
import { permissions } from '../../../permissions/permissions.table'
import { rolePermissionSchema } from '../../schema'
import { rolePermissions, roles } from '../../roles.table'
import type { Scope } from './$types'

const { defineRoute } = forScope<Scope>()

export const GET = defineRoute({
  ...requirePermission('list-role-permissions'),
  query: listQuery().extend({
    search: z.string().trim().optional(),
    sort: z.enum(['permissionCode', 'name', 'description', 'assigned']).default('permissionCode'),
  }),
  response: z.object({ data: z.array(rolePermissionSchema), meta: listMetaSchema }),
  action: async ({ params: { roleId }, query: { search, sort, order, page, pageSize } }) => {
    const db = getDb()
    if (!(await db.select({ id: roles.id }).from(roles).where(eq(roles.id, roleId)).limit(1))[0]) throw notFound()
    const pattern = search ? `%${search}%` : undefined
    const where = and(eq(permissions.active, true), pattern ? or(ilike(permissions.permissionCode, pattern), ilike(permissions.name, pattern), ilike(permissions.description, pattern)) : undefined)
    const sortColumn = sort === 'assigned' ? sql`coalesce(${rolePermissions.active}, false)` : permissions[sort]
    const offset = (page - 1) * pageSize
    const rows = await db
      .select({ id: permissions.id, permissionCode: permissions.permissionCode, name: permissions.name, description: permissions.description, assigned: rolePermissions.active })
      .from(permissions)
      .leftJoin(rolePermissions, and(eq(rolePermissions.permissionId, permissions.id), eq(rolePermissions.roleId, roleId)))
      .where(where)
      .orderBy(order === 'desc' ? desc(sortColumn) : asc(sortColumn), asc(permissions.id))
      .limit(pageSize)
      .offset(offset)
    const total = rows.length < pageSize && (offset === 0 || rows.length > 0)
      ? offset + rows.length
      : (await db.select({ value: count() }).from(permissions).where(where))[0]!.value
    return { data: rows.map((row) => ({ ...row, assigned: row.assigned === true })), meta: { page, pageSize, total } }
  },
})
