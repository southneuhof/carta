import { and, asc, count, desc, eq, getTableColumns, ilike, or, sql, type SQL } from 'drizzle-orm'
import { getTableConfig, type PgColumn, type PgQueryResultHKT, type PgTable, type PgTransactionConfig } from 'drizzle-orm/pg-core'
import type { PgAsyncDatabase } from 'drizzle-orm/pg-core/async'
import { z } from 'zod'
import type { Entity } from './entity.js'
import { validationError } from './errors.js'
import { baseListQueryShape, type ParsedListQuery, type ResourceAdapter, type ResourceOperations, type ScopeReadConfig } from './routes.js'

type PgCommands = Pick<PgAsyncDatabase<PgQueryResultHKT>, 'select' | 'insert' | 'update' | 'delete'>
export interface PgDb extends PgCommands {
  transaction?<T>(run: (tx: PgCommands) => Promise<T>, config?: PgTransactionConfig): Promise<T>
}

export const pgAdapter = (db: PgDb | (() => PgDb)): ResourceAdapter => (entity, read) => pgResource(db, entity, read)

const INT_RANGES: Record<string, readonly [number, number]> = {
  smallint: [-32_768, 32_767], smallserial: [-32_768, 32_767],
  integer: [-2_147_483_648, 2_147_483_647], serial: [-2_147_483_648, 2_147_483_647],
}
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const DECIMAL_RE = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i

function columnPredicate(column: PgColumn, field: string, value: unknown) {
  const type = column.getSQLType()
  function fail(): never { throw validationError([{ path: [field], message: `Invalid ${type} value.` }]) }
  const raw = typeof value === 'bigint' || typeof value === 'number' || typeof value === 'boolean' ? String(value) : value
  if (typeof raw !== 'string') fail()
  if (type === 'boolean') return raw === 'true' || raw === 'false' ? eq(column, raw === 'true') : fail()
  const range = INT_RANGES[type]
  if (range) {
    const n = Number(raw)
    return /^-?\d+$/.test(raw) && Number.isSafeInteger(n) && n >= range[0] && n <= range[1] ? eq(column, n) : fail()
  }
  if (type === 'bigint' || type === 'bigserial') {
    if (!/^-?\d+$/.test(raw) || (typeof value === 'number' && !Number.isSafeInteger(value))) fail()
    const n = BigInt(raw)
    return n >= -(2n ** 63n) && n < 2n ** 63n ? eq(sql`${column}`, n) : fail()
  }
  if (type === 'uuid') return UUID_RE.test(raw) ? eq(column, raw) : fail()
  if (/^(numeric|decimal|real|double precision)(?:\(|$)/.test(type)) {
    return DECIMAL_RE.test(raw) && Number.isFinite(Number(raw)) ? eq(sql`${column}`, raw) : fail()
  }
  return eq(column, raw)
}

export function pgResource(db: PgDb | (() => PgDb), entity: Entity, read: ScopeReadConfig = {}): ResourceOperations {
  const getDb = typeof db === 'function' ? db : () => db
  const table = entity.table as PgTable
  const columns = getTableColumns(table)
  const values = Object.values(columns)
  const byName = new Map(values.map((col) => [col.name, col]))
  const declaredPrimary = getTableConfig(table).primaryKeys[0]?.columns.map(({ name }) => byName.get(name)!)
  const inlinePrimary = values.filter((col) => col.primary)
  const primary = declaredPrimary ?? (inlinePrimary.length ? inlinePrimary : columns.id ? [columns.id] : [])
  const [key] = primary
  const searchable = read.searchColumns ?? values.filter((col) => col.dataType.startsWith('string'))
  const tieBreak = [...new Set([...(read.tieBreak ?? []), ...primary])]
  const queryShape = read.query instanceof z.ZodObject ? read.query.shape : undefined
  const findColumn = (name: string) => Object.hasOwn(columns, name) ? columns[name] : undefined

  const keyWhere = (id: string, where: readonly unknown[]) => {
    if (!read.keyWhere && (!key || primary.length !== 1)) throw new Error(`"${entity.name}" needs a keyWhere function.`)
    return and(read.keyWhere ? read.keyWhere(id) : columnPredicate(key, 'id', id), ...where as readonly (SQL | undefined)[])
  }

  return {
    async list({ query, where }: { query: ParsedListQuery; where: readonly unknown[] }) {
      const { page, pageSize, search, sort, order } = query
      const listWhere = read.listWhere?.(query)
      const filters: SQL[] = []
      for (const [name, value] of Object.entries(query)) {
        if (Object.hasOwn(baseListQueryShape, name) || value === undefined) continue
        const column = findColumn(name)
        if (column) { filters.push(columnPredicate(column, name, value)); continue }
        if (!read.listWhere || (queryShape ? !Object.hasOwn(queryShape, name) : listWhere === undefined)) {
          throw validationError([{ path: [name], message: 'Unknown filter.' }])
        }
      }
      const pattern = search === undefined ? undefined : `%${search.replace(/[%_\\]/g, '\\$&')}%`
      if (pattern !== undefined && !searchable.length) throw validationError([{ path: ['search'], message: 'Search is not supported.' }])
      const searchWhere = pattern === undefined ? undefined : or(...searchable.map((col) => ilike(sql`${col}::text`, pattern)))
      const predicate = and(listWhere, ...filters, searchWhere, ...where as readonly (SQL | undefined)[])
      const custom = read.orderBy?.(query)
      const column = sort === undefined ? read.defaultSort?.column ?? tieBreak[0] : findColumn(sort)
      if (custom === undefined && sort !== undefined && !column) throw validationError([{ path: ['sort'], message: 'Unknown sort column.' }])
      const ordered = custom === undefined ? (column ? [order === 'desc' ? desc(column) : asc(column)] : []) : [custom].flat().map((p) => sql`${p}`)
      const ordering = [...ordered, ...tieBreak.filter((p) => p !== column || custom !== undefined).map(asc)]
      const readPage = async (conn: PgCommands) => {
        const data = await conn.select().from(table).where(predicate).orderBy(...ordering).limit(pageSize).offset((page - 1) * pageSize)
        const [{ total }] = await conn.select({ total: count() }).from(table).where(predicate)
        return { data, total }
      }
      const conn = getDb()
      return conn.transaction ? conn.transaction(readPage, { isolationLevel: 'repeatable read' }) : readPage(conn)
    },
    async detail({ id, where }) { return (await getDb().select().from(table).where(keyWhere(id, where)).limit(1))[0] ?? null },
    async create({ input, values }) {
      const [record] = await getDb().insert(table).values({ ...input, ...values }).returning()
      if (!record) throw new Error(`Insert into "${entity.name}" returned no row.`)
      return record
    },
    async update({ id, where, input, values }) { return (await getDb().update(table).set({ ...input, ...values }).where(keyWhere(id, where)).returning())[0] ?? null },
    async delete({ id, where }) { return (await getDb().delete(table).where(keyWhere(id, where)).returning({ deleted: sql<number>`1` })).length > 0 },
  }
}
