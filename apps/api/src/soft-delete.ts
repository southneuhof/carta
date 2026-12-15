import { and, eq, getTableColumns, isNull, type AnyColumn, type SQL } from 'drizzle-orm'
import type { PgColumn, PgTable } from 'drizzle-orm/pg-core'
import { deleteRoute, notFound, type Pipeline } from '@southneuhof/sprindle'
import { getDb } from './db'
import { requireOrgIdentity } from './identity'

type SoftDeleteTable = PgTable & {
  id: PgColumn; deletedAt: PgColumn; deletedByUserId: PgColumn; deletedReason?: PgColumn; updatedByUserId: PgColumn; updatedAt: PgColumn
}

export function softDeleteValues(columns: Record<string, PgColumn>, userId: string, reason = 'Soft-deleted'): Record<string, unknown> {
  const timestamp = new Date().toISOString()
  return { deletedByUserId: userId, deletedAt: timestamp, updatedByUserId: userId, updatedAt: timestamp, ...(columns.deletedReason ? { deletedReason: reason } : {}) }
}

export function softDeleteRoute(options: {
  table: SoftDeleteTable; authorize: NonNullable<Pipeline['authorize']>; reason?: string; cascade?: Array<{ table: SoftDeleteTable; fkColumn: AnyColumn }>
}) {
  const columns = getTableColumns(options.table) as unknown as Record<string, PgColumn>
  return deleteRoute({
    authorize: options.authorize,
    run: async (args) => {
      const { userId } = await requireOrgIdentity(args)
      const id = args.state.id
      await getDb().transaction(async (tx) => {
        const [parent] = await tx.update(options.table).set(softDeleteValues(columns, userId, options.reason))
          .where(and(eq(columns.id, id), isNull(columns.deletedAt), ...args.state.where as SQL[])).returning({ id: columns.id })
        if (!parent) throw notFound()
        for (const child of options.cascade ?? []) {
          const childCols = getTableColumns(child.table) as unknown as Record<string, PgColumn>
          await tx.update(child.table).set(softDeleteValues(childCols, userId, options.reason))
            .where(and(eq(child.fkColumn, id), isNull(childCols.deletedAt)))
        }
      })
    },
  })
}
