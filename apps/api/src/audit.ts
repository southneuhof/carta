import { getTableColumns } from 'drizzle-orm'
import type { DataWriteHook } from '@southneuhof/sprindle'
import type { PgTable } from 'drizzle-orm/pg-core'
import { requireOrgIdentity } from './identity'

export const auditStamp: DataWriteHook = async ({ c, entity, identity, operation }) => {
  const { userId } = await requireOrgIdentity({ c, identity })
  const columns = getTableColumns(entity.table as PgTable)
  const timestamp = new Date().toISOString()
  const values: Record<string, unknown> = {}
  if ('updatedByUserId' in columns) values.updatedByUserId = userId
  if ('updatedAt' in columns) values.updatedAt = timestamp
  if (operation === 'create') {
    if ('createdByUserId' in columns) values.createdByUserId = userId
    if ('createdAt' in columns) values.createdAt = timestamp
  }
  return values
}
