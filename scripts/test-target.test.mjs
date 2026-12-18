import { strict as assert } from 'node:assert'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test, afterEach } from 'node:test'
import { assertTestTarget, checkE2eTarget } from '../apps/api/scripts/test-target.mjs'

const roots = []
const valid = { DATABASE_URL: 'postgresql://test:local@localhost:5432/carta_api_test', CARTA_DATABASE_PURPOSE: 'test', CARTA_TEST_DATABASE_NAME: 'carta_api_test' }
function setup(values = valid, development = 'postgresql://dev:local@localhost:5432/carta') {
  const cwd = mkdtempSync(join(tmpdir(), 'carta-test-target-')); roots.push(cwd)
  if (values) writeFileSync(join(cwd, '.env.test'), Object.entries(values).map(([k, v]) => `${k}=${v.includes('#') ? JSON.stringify(v) : v}`).join('\n'))
  if (development) writeFileSync(join(cwd, '.env'), `DATABASE_URL=${development}\n`)
  return cwd
}
afterEach(() => { for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true }) })

test('API tests require an explicit file, purpose and pinned database name', () => {
  assert.throws(() => assertTestTarget({ cwd: setup(null), env: valid }), /\.env.test/)
  for (const key of ['DATABASE_URL', 'CARTA_DATABASE_PURPOSE', 'CARTA_TEST_DATABASE_NAME']) {
    const value = { ...valid }; delete value[key]
    assert.throws(() => assertTestTarget({ cwd: setup(value), env: valid }), new RegExp(key))
  }
})
test('API tests reject wrong purpose, name, default databases and inherited overrides', () => {
  for (const overrides of [
    { CARTA_DATABASE_PURPOSE: 'development' },
    { CARTA_TEST_DATABASE_NAME: 'other' },
    { DATABASE_URL: 'postgresql://test:local@localhost/postgres', CARTA_TEST_DATABASE_NAME: 'postgres' },
    { DATABASE_URL: 'https://localhost/carta_api_test' },
  ]) {
    const env = { ...valid, ...overrides }
    assert.throws(() => assertTestTarget({ cwd: setup(env), env }), /test|database|PostgreSQL/)
  }
  const cwd = setup()
  for (const overrides of [{ DATABASE_URL: 'postgresql://dev:local@remote/carta' }, { CARTA_DATABASE_PURPOSE: 'development' }, { CARTA_TEST_DATABASE_NAME: 'other' }]) {
    assert.throws(() => assertTestTarget({ cwd, env: { ...valid, ...overrides } }), /effective|override/)
  }
})
test('the test target cannot equal the development target with different credentials or loopback spelling', () => {
  for (const host of ['localhost', '127.0.0.1', '[::1]']) {
    const cwd = setup(valid, `postgres://other:credentials@${host}/carta_api_test`)
    assert.throws(() => assertTestTarget({ cwd, env: valid }), /development/)
  }
})
test('valid isolated configuration returns only non-secret identity information', () => {
  const result = assertTestTarget({ cwd: setup(), env: valid })
  assert.deepEqual(result, { purpose: 'test', hostname: 'localhost', port: '5432', database: 'carta_api_test' })
  assert.ok(!JSON.stringify(result).includes('postgresql://'))
})

test('connection-string query parameters cannot redirect the declared test target', () => {
  for (const key of ['host', 'hostaddr', 'port', 'database', 'dbname', 'service']) {
    const env = { ...valid, DATABASE_URL: `${valid.DATABASE_URL}?${key}=other` }
    assert.throws(() => assertTestTarget({ cwd: setup(env), env }), /override|target/)
  }
})

test('isolated PGlite test targets return non-secret identity and reject dev collisions', () => {
  const pgliteValid = { DATABASE_URL: 'pglite://.local/db/test', CARTA_DATABASE_PURPOSE: 'test', CARTA_TEST_DATABASE_NAME: 'test' }
  const cwd = setup(pgliteValid, 'pglite://.local/db/dev')
  const result = assertTestTarget({ cwd, env: pgliteValid })
  assert.deepEqual(result, { purpose: 'test', kind: 'pglite', directory: join(cwd, '.local/db/test'), database: 'test' })
  assert.ok(!JSON.stringify(result).includes('pglite://'))

  const collisionCwd = setup(pgliteValid, 'pglite://./.local/db/test')
  assert.throws(() => assertTestTarget({ cwd: collisionCwd, env: pgliteValid }), /development/)
})

test('invalid PGlite targets are rejected', () => {
  for (const url of [
    'pglite://',
    'pglite://memory://',
    'pglite://.local/db/test?foo=bar',
    'pglite://.local/db/test#section',
    'pglite://.',
    'pglite://..',
    'pglite:///',
  ]) {
    const env = { DATABASE_URL: url, CARTA_DATABASE_PURPOSE: 'test', CARTA_TEST_DATABASE_NAME: 'test' }
    assert.throws(() => assertTestTarget({ cwd: setup(env, 'pglite://.local/db/dev'), env }), /PGlite|database/)
  }
})

function setupE2e(e2eValues, devValues) {
  const apiRoot = mkdtempSync(join(tmpdir(), 'carta-e2e-target-'))
  roots.push(apiRoot)
  writeFileSync(join(apiRoot, '.env'), Object.entries(devValues).map(([k, v]) => `${k}=${v}`).join('\n'))
  writeFileSync(join(apiRoot, '.env.e2e'), Object.entries(e2eValues).map(([k, v]) => `${k}=${v}`).join('\n'))
  return apiRoot
}

test('E2E local storage targets accept distinct buckets and reject dev collisions including normalized paths', () => {
  const devBase = { DATABASE_URL: 'pglite://.local/db/dev', S3_ENDPOINT: 'local://.local/storage', S3_BUCKET: 'carta-dev' }
  const e2eBase = { DATABASE_URL: 'pglite://.local/db/e2e', CARTA_DATABASE_PURPOSE: 'e2e', CARTA_E2E_DATABASE_NAME: 'e2e', S3_BUCKET: 'carta-e2e' }

  const distinctRoot = setupE2e(e2eBase, devBase)
  const result = checkE2eTarget({ apiRoot: distinctRoot, env: {}, baseDir: distinctRoot })
  assert.equal(result.bucket, 'carta-e2e')

  const sameBucketRoot = setupE2e({ ...e2eBase, S3_BUCKET: 'carta-dev' }, devBase)
  assert.throws(() => checkE2eTarget({ apiRoot: sameBucketRoot, env: {}, baseDir: sameBucketRoot }), /development/)

  const normalizedPathRoot = setupE2e({ ...e2eBase, S3_ENDPOINT: 'local://./.local/storage', S3_BUCKET: 'carta-dev' }, devBase)
  assert.throws(() => checkE2eTarget({ apiRoot: normalizedPathRoot, env: {}, baseDir: normalizedPathRoot }), /development/)
})

test('checkE2eTarget skips HTTP S3 collision validation when credentials are incomplete and enforces it when complete', () => {
  const e2eBase = { DATABASE_URL: 'pglite://.local/db/e2e', CARTA_DATABASE_PURPOSE: 'e2e', CARTA_E2E_DATABASE_NAME: 'e2e', S3_BUCKET: 'carta-e2e' }
  const incompleteRoot = setupE2e(e2eBase, {
    DATABASE_URL: 'pglite://.local/db/dev',
    S3_ENDPOINT: 'http://localhost:9000',
    S3_BUCKET: 'carta-dev',
  })
  const result = checkE2eTarget({ apiRoot: incompleteRoot, env: {}, baseDir: incompleteRoot })
  assert.equal(result.bucket, 'carta-e2e')

  const collidingS3Root = setupE2e({ ...e2eBase, S3_BUCKET: 'carta-dev' }, {
    DATABASE_URL: 'pglite://.local/db/dev',
    S3_ENDPOINT: 'http://localhost:9000',
    S3_BUCKET: 'carta-dev',
    S3_ACCESS_KEY: 'key',
    S3_SECRET_KEY: 'secret',
  })
  assert.throws(() => checkE2eTarget({ apiRoot: collidingS3Root, env: {}, baseDir: collidingS3Root }), /development/)
})
