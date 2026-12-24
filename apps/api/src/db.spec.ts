import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { sql } from 'drizzle-orm'
import { Client, Pool, type PoolClient } from 'pg'
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest'
import { closeDb, getDb, hasActiveTransaction, runInTransaction } from './db'

const loadModule = createRequire(import.meta.url)
let sharedPgliteRoot: string | undefined
let pgliteDir: string
let prevUrl: string | undefined
let prevNodeEnv: string | undefined

async function ensurePgliteTemplate(): Promise<string> {
  const pkgPath = resolve(import.meta.dirname, '../node_modules/@electric-sql/pglite/package.json')
  const { version } = JSON.parse(readFileSync(pkgPath, 'utf8')) as { version: string }
  const templateDir = resolve(import.meta.dirname, '../node_modules/.cache', `pglite-template-${version}`)
  if (existsSync(join(templateDir, 'PG_VERSION'))) return templateDir
  mkdirSync(dirname(templateDir), { recursive: true })
  const staging = `${templateDir}.${process.pid}.${Date.now()}.tmp`
  const { PGlite } = loadModule('@electric-sql/pglite') as typeof import('@electric-sql/pglite')
  const client = new PGlite(staging)
  try {
    await client.waitReady
    await client.close()
    try {
      renameSync(staging, templateDir)
    } catch (error) {
      if (!existsSync(join(templateDir, 'PG_VERSION'))) throw error
    }
  } finally {
    rmSync(staging, { recursive: true, force: true })
  }
  return templateDir
}

beforeAll(async () => {
  const templateDir = await ensurePgliteTemplate()
  sharedPgliteRoot = mkdtempSync(join(tmpdir(), 'carta-pglite-'))
  pgliteDir = join(sharedPgliteRoot, 'db')
  cpSync(templateDir, pgliteDir, { recursive: true })
}, 30_000)

afterAll(() => {
  if (sharedPgliteRoot) rmSync(sharedPgliteRoot, { recursive: true, force: true })
})

beforeEach(async () => {
  prevUrl = process.env.DATABASE_URL
  prevNodeEnv = process.env.NODE_ENV
  await closeDb()
})

afterEach(async () => {
  if (prevUrl === undefined) delete process.env.DATABASE_URL
  else process.env.DATABASE_URL = prevUrl
  if (prevNodeEnv === undefined) delete process.env.NODE_ENV
  else process.env.NODE_ENV = prevNodeEnv
  await closeDb()
}, 30_000)

it('releases the client after a failed BEGIN and keeps the pool available', async () => {
  const db = getDb()
  const pool = db.$client
  if (!(pool instanceof Pool)) return
  const checkedOut = new Set<PoolClient>()
  pool.on('acquire', (client) => checkedOut.add(client))
  pool.on('release', (_error, client) => checkedOut.delete(client))
  const query = vi.spyOn(Client.prototype, 'query')

  try {
    for (let attempt = 0; attempt < 6; attempt++) {
      query.mockRejectedValueOnce(new Error('Injected BEGIN failure'))
      await expect(db.transaction(async () => {
        throw new Error('The transaction body ran')
      })).rejects.toThrow(/begin/i)
      expect(checkedOut.size).toBe(0)
    }
    expect(pool.totalCount).toBe(0)
    expect((await db.execute(sql`select 1 as value`)).rows).toEqual([{ value: 1 }])
  } finally {
    query.mockRestore()
    for (const client of checkedOut) client.release()
  }
})

it('refuses embedded PGlite when NODE_ENV is production and allows it otherwise', async () => {
  process.env.DATABASE_URL = `pglite://${pgliteDir}`
  process.env.NODE_ENV = 'production'
  expect(() => getDb()).toThrow(/PostgreSQL/i)

  process.env.NODE_ENV = 'test'
  expect((await getDb().execute(sql`select 1 as value`)).rows).toEqual([{ value: 1 }])
}, 30_000)

it('persists committed PGlite writes across closeDb and rolls back failed transactions', async () => {
  process.env.DATABASE_URL = `pglite://${pgliteDir}`
  process.env.NODE_ENV = 'test'

  const db = getDb()
  await db.execute(sql`create table pglite_persist_check (id text primary key)`)
  await db.execute(sql`insert into pglite_persist_check (id) values ('committed')`)

  await expect(db.transaction(async (tx) => {
    await tx.execute(sql`insert into pglite_persist_check (id) values ('rolled-back')`)
    throw new Error('Abort transaction')
  })).rejects.toThrow('Abort transaction')

  await closeDb()

  const reopened = getDb()
  const rows = (await reopened.execute(sql`select id from pglite_persist_check order by id`)).rows
  expect(rows).toEqual([{ id: 'committed' }])
}, 30_000)

it('refuses a PGlite directory held by a live process and recovers from a stale lockfile', async () => {
  process.env.DATABASE_URL = `pglite://${pgliteDir}`
  process.env.NODE_ENV = 'test'
  const lockPath = `${pgliteDir}.carta.lock`

  writeFileSync(lockPath, `${process.pid}\n`)
  expect(() => getDb()).toThrow(/in use/i)

  const exited = spawnSync(process.execPath, ['-e', ''])
  expect(exited.pid).toBeGreaterThan(0)
  writeFileSync(lockPath, `${exited.pid}\n`)

  expect((await getDb().execute(sql`select 1 as value`)).rows).toEqual([{ value: 1 }])
  expect(readFileSync(lockPath, 'utf8').trim()).toBe(String(process.pid))

  await closeDb()
  expect(existsSync(lockPath)).toBe(false)
}, 30_000)

it('binds getDb to the active transaction and supports nested savepoints', async () => {
  await getDb().execute(sql`drop table if exists tx_als_check`)
  await getDb().execute(sql`create table tx_als_check (id text primary key)`)
  try {
    expect(hasActiveTransaction()).toBe(false)

    await expect(runInTransaction(async () => {
      expect(hasActiveTransaction()).toBe(true)
      await getDb().execute(sql`insert into tx_als_check (id) values ('aborted')`)
      throw new Error('rollback-outer')
    })).rejects.toThrow('rollback-outer')
    expect(hasActiveTransaction()).toBe(false)
    expect((await getDb().execute(sql`select id from tx_als_check`)).rows).toEqual([])

    await runInTransaction(async () => {
      await getDb().execute(sql`insert into tx_als_check (id) values ('outer')`)
      await expect(runInTransaction(async () => {
        await getDb().execute(sql`insert into tx_als_check (id) values ('inner-aborted')`)
        throw new Error('rollback-inner')
      })).rejects.toThrow('rollback-inner')
      await getDb().execute(sql`insert into tx_als_check (id) values ('after-savepoint')`)
    })

    expect((await getDb().execute(sql`select id from tx_als_check order by id`)).rows).toEqual([
      { id: 'after-savepoint' },
      { id: 'outer' },
    ])
  } finally {
    await getDb().execute(sql`drop table if exists tx_als_check`)
  }
})
