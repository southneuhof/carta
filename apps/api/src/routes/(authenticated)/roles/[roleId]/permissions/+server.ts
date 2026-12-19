import { forScope, listMetaSchema, notFound, readQuery } from '@southneuhof/sprindle'
import { compilePgList, paginatePg } from '@southneuhof/sprindle/pg'
import { and, count, eq, sql } from 'drizzle-orm'
import { z } from 'zod/v4'
import { getDb } from '../../../../../db'
import { requirePermission } from '../../../../../identity'
import { permissions } from '../../../permissions/schema'
import { rolePermissions, rolePermissionSchema, roles } from '../../schema'
import type { Scope } from './$types'

const { defineRoute } = forScope<Scope>()

const assigned = sql<boolean>`coalesce(${rolePermissions.active}, false)`

const permissionRead = {
  searchColumns: [permissions.permissionCode, permissions.name, permissions.description],
  sort: {
    permissionCode: permissions.permissionCode,
    name: permissions.name,
    description: permissions.description,
    assigned,
  },
  defaultSort: { column: permissions.permissionCode, order: 'asc' as const },
  tieBreak: [permissions.id],
}

const querySchema = readQuery(permissionRead).extend({
  search: z.string().trim().optional(),
})

export const GET = defineRoute({
  ...requirePermission('list-role-permissions'),
  query: querySchema,
  response: z.object({ data: z.array(rolePermissionSchema), meta: listMetaSchema }),
  action: async ({ params, query }) => {
    const role = (await getDb().select({ id: roles.id }).from(roles).where(eq(roles.id, params.roleId)).limit(1))[0]
    if (!role) throw notFound()
    const plan = compilePgList({
      query: { ...query, search: query.search || undefined },
      where: [eq(permissions.active, true)],
    }, permissionRead)
    const { data, total } = await paginatePg(getDb, async (tx) => {
      const rows = await tx
        .select({
          id: permissions.id,
          permissionCode: permissions.permissionCode,
          name: permissions.name,
          description: permissions.description,
          assigned,
        })
        .from(permissions)
        .leftJoin(rolePermissions, and(
          eq(rolePermissions.permissionId, permissions.id),
          eq(rolePermissions.roleId, params.roleId),
        ))
        .where(plan.where)
        .orderBy(...plan.orderBy)
        .limit(plan.limit)
        .offset(plan.offset)
      const [{ value }] = await tx.select({ value: count() }).from(permissions).where(plan.where)
      return { data: rows, total: value }
    })
    return { data, meta: { page: query.page, pageSize: query.pageSize, total } }
  },
})
