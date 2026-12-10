import { list, validationError } from '@southneuhof/sprindle'
import { and, asc, count, desc, eq, getTableColumns, ilike, or, type SQL } from 'drizzle-orm'
import { getDb } from '../../../../db'
import { requirePermission } from '../../../../identity'
import { userSelectSchema } from '../schema'
import { users } from '../users.table'

const userColumns = getTableColumns(users) as Record<string, unknown>
const userReservedQueryKeys = new Set(['page', 'limit', 'search', 'sort', 'order'])

function equalityFilters(
  query: Record<string, unknown>,
  columns: Record<string, unknown>,
  options: { ignore?: ReadonlySet<string>; reservedKeys?: ReadonlySet<string> } = {},
): SQL[] {
  const skip = new Set([...(options.reservedKeys ?? new Set(['page', 'limit', 'search', 'sort', 'order', 'permission'])), ...(options.ignore ?? [])])
  const filters: SQL[] = []
  for (const [key, value] of Object.entries(query)) {
    if (skip.has(key) || value === undefined || value === '') continue
    const column = columns[key]
    if (!column) throw validationError(`Unknown query parameter "${key}".`)
    filters.push(eq(column as never, value as never))
  }
  return filters
}

function searchCondition(query: Record<string, unknown>, columns: Record<string, unknown>, searchable: readonly string[]): SQL | undefined {
  const search = typeof query.search === 'string' && query.search ? `%${query.search}%` : undefined
  if (!search) return undefined
  return or(...searchable.map((field) => ilike(columns[field] as never, search)))
}

function orderClause(query: Record<string, unknown>, columns: Record<string, unknown>, fallback: SQL[]): SQL[] {
  if (!query.sort) return fallback
  const column = columns[String(query.sort)]
  if (!column) throw validationError(`Unknown sort column "${String(query.sort)}".`)
  return [query.order === 'desc' ? desc(column as never) : asc(column as never)]
}

function listWhere(query: Record<string, unknown>) {
  const search = searchCondition(query, userColumns, ['name', 'email'])
  const conditions = [
    ...equalityFilters(query, userColumns, { reservedKeys: userReservedQueryKeys }),
    ...(search ? [search] : []),
  ]
  return conditions.length ? and(...conditions) : undefined
}

export const GET = list({
  authorize: requirePermission('list-users'),
  run: async (args) => {
    const query = args.state.query
    const where = listWhere(query)
    const { page, limit } = query
    const offset = (page - 1) * limit
    const db = getDb()
    const rows = await db.select().from(users).where(where)
      .orderBy(...orderClause(query, userColumns, [asc(users.name)]), asc(users.id)).limit(limit).offset(offset)
    const total = rows.length < limit && (offset === 0 || rows.length > 0)
      ? offset + rows.length
      : (await db.select({ value: count() }).from(users).where(where))[0]!.value
    return {
      data: rows.map((row) => userSelectSchema.parse(row)),
      total,
    }
  },
})
