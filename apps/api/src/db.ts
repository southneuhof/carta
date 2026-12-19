import { AsyncLocalStorage } from 'node:async_hooks'
import { mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname } from 'node:path'
import type { PGlite } from '@electric-sql/pglite'
import type { EmptyRelations } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/node-postgres'
import type { PgQueryResultHKT, PgTransactionConfig } from 'drizzle-orm/pg-core'
import type { PgAsyncDatabase, PgAsyncTransaction } from 'drizzle-orm/pg-core/async'
import { Pool } from 'pg'
import { acquirePgliteLock, assertDatabaseAllowed, parseDatabaseTarget, type DatabaseTarget } from './db-target'
import { invalidateIdentityCache } from './identity'

export interface DbQueryResult<TRow = Record<string, unknown>> {
  rows: TRow[]
}

export interface DbQueryResultHKT extends PgQueryResultHKT {
  type: DbQueryResult<this['row']>
}

export type Db = PgAsyncDatabase<DbQueryResultHKT> & { $client: Pool | PGlite }
export type Tx = PgAsyncTransaction<DbQueryResultHKT, EmptyRelations>
export type DbOrTx = Db | Tx

interface RequestDbContext {
  connectionString?: string
  target?: DatabaseTarget
  pool?: Pool
  db?: Db
}

const requestDbStorage = new AsyncLocalStorage<RequestDbContext>()
const txStorage = new AsyncLocalStorage<Tx>()

let pool: Pool | undefined
let pglite: PGlite | undefined
let releasePgliteLock: (() => void) | undefined
let currentTarget: DatabaseTarget | undefined
let db: Db | undefined

function createPostgresDb(connectionString: string): { pool: Pool; db: Db } {
  const clientPool = new Pool({
    connectionString,
    max: 5,
    connectionTimeoutMillis: 5_000,
    idleTimeoutMillis: 10_000,
    query_timeout: 15_000,
    allowExitOnIdle: true,
  })
  clientPool.on('error', (error) => { console.error(error) })
  const pgDb = drizzle({ client: clientPool })
  pgDb.transaction = async (run, config) => {
    const client = await clientPool.connect()
    let callbackFailed = false
    let callbackError: unknown
    let releaseError: Error | undefined
    try {
      return await drizzle({ client }).transaction(async (tx) => {
        try {
          return await run(tx)
        } catch (error) {
          callbackFailed = true
          callbackError = error
          throw error
        }
      }, config)
    } catch (error) {
      if (!callbackFailed || error !== callbackError) {
        releaseError = error instanceof Error ? error : new Error('Database transaction failed.', { cause: error })
      }
      throw error
    } finally {
      client.release(releaseError)
    }
  }
  return { pool: clientPool, db: pgDb as unknown as Db }
}

function loadTarget(): DatabaseTarget {
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) throw new Error('DATABASE_URL is required.')
  const target = parseDatabaseTarget(connectionString)
  assertDatabaseAllowed(target)
  return target
}

export function hasRequestDb(): boolean {
  return requestDbStorage.getStore() !== undefined
}

export async function runWithRequestDb<T>(
  connectionString: string | undefined,
  callback: () => T | Promise<T>,
  options?: { waitUntil?: (promise: Promise<unknown>) => void },
): Promise<T> {
  const context: RequestDbContext = { connectionString }
  return requestDbStorage.run(context, async () => {
    try {
      return await callback()
    } finally {
      if (context.pool) {
        const closing = context.pool.end().catch((error) => { console.error(error) })
        if (options?.waitUntil) options.waitUntil(closing)
        else await closing
      }
    }
  })
}

function resolveRequestTarget(store: RequestDbContext): DatabaseTarget {
  if (store.target) return store.target
  if (!store.connectionString) throw new Error('DATABASE_URL is required.')
  const target = parseDatabaseTarget(store.connectionString)
  assertDatabaseAllowed(target)
  store.target = target
  return target
}

export function getDatabaseTarget(): DatabaseTarget {
  const store = requestDbStorage.getStore()
  if (store?.connectionString) return resolveRequestTarget(store)
  return currentTarget ?? loadTarget()
}

export function hasActiveTransaction(): boolean {
  return txStorage.getStore() !== undefined
}

export function getDb(): Db {
  const activeTx = txStorage.getStore()
  if (activeTx) return activeTx as unknown as Db
  const store = requestDbStorage.getStore()
  if (store !== undefined) {
    if (store.db) return store.db
    const target = resolveRequestTarget(store)
    if (target.kind === 'pglite') {
      throw new Error('Embedded PGlite is not allowed in production. Set DATABASE_URL to a PostgreSQL URL.')
    }
    const created = createPostgresDb(target.connectionString)
    store.pool = created.pool
    store.db = created.db
    return created.db
  }

  if (!db) {
    const target = loadTarget()
    if (target.kind === 'pglite') {
      const releaseLock = acquirePgliteLock(target.directory)
      try {
        mkdirSync(dirname(target.directory), { recursive: true })
        const loadModule = createRequire(import.meta.url)
        const { PGlite: PGliteClient } = loadModule('@electric-sql/pglite') as typeof import('@electric-sql/pglite')
        const { drizzle: drizzlePglite } = loadModule('drizzle-orm/pglite') as typeof import('drizzle-orm/pglite')
        const client = new PGliteClient(target.directory)
        pglite = client
        releasePgliteLock = releaseLock
        db = drizzlePglite({ client }) as unknown as Db
        currentTarget = target
      } catch (error) {
        releaseLock()
        throw error
      }
    } else {
      const created = createPostgresDb(target.connectionString)
      pool = created.pool
      db = created.db
      currentTarget = target
    }
  }
  return db
}

export function runInTransaction<T>(
  run: (tx: Tx) => Promise<T>,
  config?: PgTransactionConfig,
): Promise<T> {
  const active = txStorage.getStore()
  if (active) return active.transaction((nested) => txStorage.run(nested, () => run(nested)))
  return getDb().transaction((tx) => txStorage.run(tx, () => run(tx)), config)
}

export function transactional(config?: PgTransactionConfig) {
  return {
    around: (_args: unknown, next: () => Promise<Response>) => runInTransaction(() => next(), config),
  }
}

export async function closeDb() {
  const activePool = pool
  const activePglite = pglite
  const releaseLock = releasePgliteLock
  pool = undefined
  pglite = undefined
  releasePgliteLock = undefined
  db = undefined
  currentTarget = undefined
  try {
    if (activePool) await activePool.end()
    if (activePglite) await activePglite.close()
  } finally {
    releaseLock?.()
    invalidateIdentityCache()
  }
}
