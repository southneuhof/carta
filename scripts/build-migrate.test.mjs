import assert from 'node:assert/strict'
import { test } from 'node:test'
import { maybeRunBuildMigrations } from './build-migrate.mjs'

const databaseUrl = 'postgresql://localhost/carta'
const pgliteUrl = 'pglite://.local/db/dev'
const failOnMigration = () => assert.fail('Unexpected migration')

test('local builds skip migrations even with a PostgreSQL URL', () => {
  const result = maybeRunBuildMigrations({ env: { DATABASE_URL: databaseUrl }, runMigrate: failOnMigration })
  assert.deepEqual(result, { ran: false, reason: 'local' })
})

test('hosted builds migrate PostgreSQL, skip a missing URL, and reject PGlite', () => {
  for (const provider of ['VERCEL', 'WORKERS_CI', 'CF_PAGES']) {
    const env = { [provider]: '1' }
    assert.deepEqual(maybeRunBuildMigrations({ env, runMigrate: failOnMigration }), { ran: false, reason: 'no-database-url' })
    assert.throws(
      () => maybeRunBuildMigrations({ env: { ...env, DATABASE_URL: pgliteUrl }, runMigrate: failOnMigration }),
      /Embedded PGlite is unsupported/,
    )
    let migratedUrl
    const result = maybeRunBuildMigrations({
      env: { ...env, DATABASE_URL: databaseUrl },
      runMigrate: (url) => { migratedUrl = url },
    })
    assert.deepEqual(result, { ran: true, reason: 'hosted', connectionString: databaseUrl })
    assert.equal(migratedUrl, databaseUrl)
  }
})

test('build migrations prefer DATABASE_URL_UNPOOLED over pooled DATABASE_URL', () => {
  const unpooledUrl = 'postgresql://direct.example/carta'
  let migratedUrl
  const result = maybeRunBuildMigrations({
    env: { VERCEL: '1', DATABASE_URL: databaseUrl, DATABASE_URL_UNPOOLED: unpooledUrl },
    runMigrate: (url) => { migratedUrl = url },
  })
  assert.deepEqual(result, { ran: true, reason: 'hosted', connectionString: unpooledUrl })
  assert.equal(migratedUrl, unpooledUrl)
})

test('the skip flag takes priority over both hosted and explicit migrations', () => {
  const result = maybeRunBuildMigrations({
    env: { CARTA_SKIP_BUILD_MIGRATE: '1', VERCEL: '1', CARTA_BUILD_MIGRATE: '1', DATABASE_URL: databaseUrl },
    runMigrate: failOnMigration,
  })
  assert.deepEqual(result, { ran: false, reason: 'skipped' })
})

test('the explicit flag requires PostgreSQL and runs migrations outside hosted builds', () => {
  const env = { CARTA_BUILD_MIGRATE: '1' }
  assert.throws(() => maybeRunBuildMigrations({ env, runMigrate: failOnMigration }), /requires DATABASE_URL/)
  assert.throws(
    () => maybeRunBuildMigrations({ env: { ...env, DATABASE_URL: pgliteUrl }, runMigrate: failOnMigration }),
    /Embedded PGlite is unsupported/,
  )
  let migratedUrl
  const result = maybeRunBuildMigrations({
    env: { ...env, DATABASE_URL: databaseUrl },
    runMigrate: (url) => { migratedUrl = url },
  })
  assert.deepEqual(result, { ran: true, reason: 'explicit', connectionString: databaseUrl })
  assert.equal(migratedUrl, databaseUrl)
})
