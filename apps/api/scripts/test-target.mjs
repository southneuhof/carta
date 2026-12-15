#!/usr/bin/env node
import { existsSync, readFileSync, realpathSync } from 'node:fs'
import { resolve } from 'node:path'
import { parseEnv } from 'node:util'
import { fileURLToPath } from 'node:url'

const TARGET_OVERRIDES = new Set(['host', 'hostaddr', 'port', 'database', 'dbname', 'service'])
const ADMIN_DATABASES = new Set(['postgres', 'template0', 'template1'])

export function databaseIdentity(value) {
  let url
  try { url = new URL(value) } catch { throw new Error('DATABASE_URL must be a PostgreSQL URL.') }
  if (!['postgres:', 'postgresql:'].includes(url.protocol) || !url.hostname) throw new Error('DATABASE_URL must be a PostgreSQL URL.')
  if ([...url.searchParams.keys()].some((k) => TARGET_OVERRIDES.has(k.toLowerCase()))) throw new Error('DATABASE_URL query parameters cannot override the declared test target.')
  const database = decodeURIComponent(url.pathname.slice(1))
  if (!database || database.includes('/')) throw new Error('DATABASE_URL must name one database.')
  const hostname = url.hostname.toLowerCase()
  const port = url.port || '5432'
  const host = ['localhost', '127.0.0.1', '[::1]'].includes(hostname) ? 'loopback' : hostname
  return { hostname, port, database, key: `${host}:${port}/${database}` }
}

function checkTarget(purpose, { root = process.cwd(), env = process.env, requireEnv = true } = {}) {
  const isE2e = purpose === 'e2e'
  const file = isE2e ? '.env.e2e' : '.env.test'
  const label = isE2e ? `apps/api/${file}` : file
  const nameKey = isE2e ? 'CARTA_E2E_DATABASE_NAME' : 'CARTA_TEST_DATABASE_NAME'
  const path = resolve(root, file)
  if (!existsSync(path)) throw new Error(isE2e ? 'apps/api/.env.e2e is missing. Run pnpm setup:local, then edit the file.' : 'API tests require .env.test; copy .env.test.example and configure an isolated test database.')
  const devPath = resolve(root, '.env')
  const dev = existsSync(devPath) ? parseEnv(readFileSync(devPath, 'utf8')) : {}
  const overrides = parseEnv(readFileSync(path, 'utf8'))
  for (const key of ['DATABASE_URL', 'CARTA_DATABASE_PURPOSE', nameKey, ...(isE2e ? ['S3_BUCKET'] : [])]) {
    if (!overrides[key]?.trim()) throw new Error(`${label} must explicitly declare ${key}.`)
    if (requireEnv ? env[key] !== overrides[key] : env[key] !== undefined && env[key] !== overrides[key]) throw new Error(`The effective ${key} differs from ${label}. Remove the inherited override.`)
  }
  if (overrides.CARTA_DATABASE_PURPOSE !== purpose) throw new Error(`CARTA_DATABASE_PURPOSE must be ${purpose}.`)
  const target = databaseIdentity(overrides.DATABASE_URL)
  if (target.database !== overrides[nameKey] || ADMIN_DATABASES.has(target.database)) throw new Error(`The ${purpose} database must match ${nameKey} and must not be a PostgreSQL administrative database.`)
  if (dev.DATABASE_URL && databaseIdentity(dev.DATABASE_URL).key === target.key) throw new Error(`The ${purpose} target must be distinct from the development database in .env.`)
  return { target, overrides, configuration: { ...dev, ...overrides } }
}

export const assertTestTarget = ({ cwd = process.cwd(), env = process.env, requireEnv = true } = {}) => {
  const { target: { hostname, port, database } } = checkTarget('test', { root: cwd, env, requireEnv })
  return { purpose: 'test', hostname, port, database }
}

export const checkE2eTarget = ({ apiRoot = process.cwd(), env = process.env } = {}) => {
  const { target, overrides, configuration } = checkTarget('e2e', { root: apiRoot, env, requireEnv: false })
  return { target, bucket: overrides.S3_BUCKET, configuration }
}

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--help')) {
    console.log('Usage: node --env-file-if-exists=.env --env-file=.env.test --import tsx scripts/test-target.mjs [--reset | --seed]\n       node --env-file-if-exists=.env --env-file=.env.e2e scripts/test-target.mjs --e2e')
  } else {
    try {
      const args = process.argv.slice(2)
      const flag = args.length <= 1 ? (args[0] ?? '') : undefined
      if (flag === undefined || !['', '--reset', '--seed', '--e2e'].includes(flag)) throw new Error('Use --reset, --seed, or --e2e.')
      if (flag === '--e2e') {
        const { target: { hostname, port, database } } = checkE2eTarget()
        console.log(JSON.stringify({ status: 'VALID', scope: 'e2e-configuration', hostname, port, database }))
      } else console.log(JSON.stringify({ status: 'VALID', scope: 'test-configuration', ...assertTestTarget() }))
      if (flag === '--reset') await (await import('./reset-db.ts')).resetDatabase()
      else if (flag === '--seed') {
        const [{ seedDatabase }, { closeDb }] = await Promise.all([import('./seed.ts'), import('../src/db.ts')])
        try { await seedDatabase() } finally { await closeDb() }
      }
    } catch (error) { console.error(`test-target: ${error.message}`); process.exitCode = 1 }
  }
}
