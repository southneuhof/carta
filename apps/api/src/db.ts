import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import { bindDomainDatabase, defineDomainSchema } from '@southneuhof/sprindle/model'
import type { DomainPart } from '@southneuhof/sprindle/model'
import { invalidateIdentityCache } from './authorization/identity-cache'
import { domains } from './domains'

let pool: Pool | undefined
let db: ReturnType<typeof drizzle> | undefined
let domainSchema: ReturnType<typeof defineDomainSchema> | undefined
/** Runs registered test-session teardowns when the pool closes (test-only). */
let onPoolClose: (() => Promise<void>) | undefined

function domainParts(): readonly DomainPart[] {
  return domains
}

export function getDb() {
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) throw new Error('DATABASE_URL is required.')

  if (!db) {
    const schema = defineDomainSchema(domainParts())
    const clientPool = new Pool({
      connectionString,
      max: 5,
      connectionTimeoutMillis: 5_000,
      idleTimeoutMillis: 10_000,
      query_timeout: 15_000,
      allowExitOnIdle: true,
    })
    clientPool.on('error', (error) => { console.error(error) })
    const relations = schema.relations as never
    db = drizzle({ client: clientPool, relations })
    db.transaction = async (run, config) => {
      const client = await clientPool.connect()
      let callbackFailed = false
      let callbackError: unknown
      let releaseError: Error | undefined
      try {
        return await drizzle({ client, relations }).transaction(async (tx) => {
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
    pool = clientPool
    bindDomainDatabase(schema, db)
    domainSchema = schema
  }
  return db
}

export function getDomainSchema() {
  getDb()
  return domainSchema!
}

export type Db = ReturnType<typeof getDb>
export type Tx = Parameters<Parameters<Db['transaction']>[0]>[0]
export type DbOrTx = Db | Tx

/** Registers teardown work that must run before the pool closes (tests only). */
export function setPoolCloseHook(hook: () => Promise<void>) {
  onPoolClose = hook
}

export async function closeDb() {
  if (onPoolClose) {
    const hook = onPoolClose
    onPoolClose = undefined
    await hook()
  }
  await pool?.end()
  pool = undefined
  db = undefined
  domainSchema = undefined
  invalidateIdentityCache()
}
