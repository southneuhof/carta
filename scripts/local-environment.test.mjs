import { strict as assert } from 'node:assert'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { checkTestTarget, formatResults, parseNeeds, preflight, redactSecrets, setupLocal } from './local-environment.mjs'

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'carta-local-env-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  writeFileSync(join(root, 'package.json'), '{"name":"fixture"}')
  mkdirSync(join(root, 'apps/api/node_modules'), { recursive: true })
  mkdirSync(join(root, 'apps/web'), { recursive: true })
  writeFileSync(join(root, 'apps/api/.env.example'), 'API_PORT=5180\nDATABASE_URL=postgresql://postgres:postgres@localhost:5432/carta\nBETTER_AUTH_SECRET=replace-with-at-least-32-random-characters\nBETTER_AUTH_URL=http://localhost:5180\nAPP_ORIGIN=http://localhost:5181\n')
  writeFileSync(join(root, 'apps/web/.env.example'), 'VITE_API_URL=http://localhost:5180\nWEB_PORT=5181\n')
  writeFileSync(join(root, 'apps/api/.env.test.example'), 'DATABASE_URL=postgresql://postgres:postgres@localhost:5432/carta_api_test\nCARTA_DATABASE_PURPOSE=test\nCARTA_TEST_DATABASE_NAME=carta_api_test\n')
  writeFileSync(join(root, 'apps/api/.env.e2e.example'), 'DATABASE_URL=postgresql://postgres:postgres@localhost:5432/carta_e2e\nCARTA_DATABASE_PURPOSE=e2e\nCARTA_E2E_DATABASE_NAME=carta_e2e\nS3_BUCKET=carta-e2e\n')
  const secret = 'a'.repeat(64)
  const { created } = setupLocal({ root, createSecret: () => secret })
  const read = (path) => readFileSync(join(root, path), 'utf8')
  const check = (needs, probes) => preflight(needs, { root, env: {}, probes })
  return { root, created, secret, read, check }
}

test('first setup copies every template and replaces only the API secret placeholder', (t) => {
  const { created, secret, read } = fixture(t)
  assert.deepEqual(created.sort(), ['apps/api/.env', 'apps/api/.env.e2e', 'apps/api/.env.test', 'apps/web/.env'])
  for (const path of created) {
    const template = read(path + '.example')
    assert.equal(read(path), path === 'apps/api/.env' ? template.replace('replace-with-at-least-32-random-characters', secret) : template)
  }
})

test('second setup preserves the exact contents of all files including custom settings', (t) => {
  const { root, created, read } = fixture(t)
  writeFileSync(join(root, 'apps/api/.env'), 'API_PORT=5180\nDATABASE_URL=postgresql://custom@localhost:5432/custom\n')
  const before = created.map(read)
  assert.deepEqual(setupLocal({ root }).created, [])
  assert.deepEqual(created.map(read), before)
})

test('unknown and duplicate --needs values fail', () => {
  assert.throws(() => parseNeeds(['--needs', 'api,unknown']), /Unknown --needs/)
  assert.throws(() => parseNeeds(['--needs=api,api']), /Duplicate/)
  assert.throws(() => parseNeeds(['--bogus']), /Unknown argument/)
})

test('test and E2E identity cannot equal the development identity', async (t) => {
  const { root, check } = fixture(t)
  writeFileSync(join(root, 'apps/api/.env.test'), 'DATABASE_URL=postgresql://postgres:postgres@localhost:5432/carta\nCARTA_DATABASE_PURPOSE=test\nCARTA_TEST_DATABASE_NAME=carta\n')
  assert.throws(() => checkTestTarget({ apiRoot: join(root, 'apps/api'), env: {} }), /distinct/)
  writeFileSync(join(root, 'apps/api/.env.e2e'), 'DATABASE_URL=postgresql://e2e@127.0.0.1/carta\nCARTA_DATABASE_PURPOSE=e2e\nCARTA_E2E_DATABASE_NAME=carta\nS3_BUCKET=carta-e2e\n')
  const result = await check(['browser'])
  assert.deepEqual(result.results, [{
    status: 'FAIL',
    purpose: 'browser',
    check: 'e2e target',
    correction: 'The E2E target must be distinct from the development database in .env.',
  }])
})

test('missing, unreachable and mismatched targets give safe corrections without secrets', async (t) => {
  const { root, check } = fixture(t)
  const secretUrl = 'postgresql://admin:s3cret-value@localhost:5432/carta_api_test'
  writeFileSync(join(root, 'apps/api/.env.test'), `DATABASE_URL=${secretUrl}\nCARTA_DATABASE_PURPOSE=test\nCARTA_TEST_DATABASE_NAME=carta_api_test\n`)
  const unavailable = await check(['api', 'web', 'test'], { queryDatabase: async () => { throw new Error(secretUrl) } })
  const { text, failed } = formatResults(unavailable)
  assert.equal(failed, 1)
  assert.ok(!text.includes('s3cret-value'))
  assert.ok(!redactSecrets(`DATABASE_URL=${secretUrl}`).includes('s3cret-value'))
  const correction = unavailable.results.find((result) => result.status === 'FAIL')
  assert.equal(correction.purpose, 'test')
  assert.match(correction.correction, /db:migrate:test/)
  const mismatch = await check(['test'], { queryDatabase: async () => 'other-database' })
  assert.equal(mismatch.results.at(-1).status, 'FAIL')
  assert.match(mismatch.results.at(-1).correction, /point apps\/api\/\.env\.test/)
})

test('api and web checks pass without a running dev server', async (t) => {
  const { results } = await fixture(t).check(['api', 'web'])
  assert.deepEqual(results.map(({ status, purpose, check }) => `${status} ${purpose} ${check}`), [
    'PASS api dependencies and configuration', 'PASS web web configuration',
  ])
})

test('matching test database probe passes and receives the configured connection', async (t) => {
  const { results } = await fixture(t).check(['test'], {
    queryDatabase: async ({ connectionString, database }) => {
      assert.equal(connectionString, 'postgresql://postgres:postgres@localhost:5432/carta_api_test')
      assert.equal(database, 'carta_api_test')
      return 'carta_api_test'
    },
  })
  assert.equal(results.at(-1).status, 'PASS')
  assert.equal(results.at(-1).check, 'connected database carta_api_test')
})

test('a missing browser executable fails before a database probe', async (t) => {
  const { root, check } = fixture(t)
  let queried = false
  const { results } = await check(['browser'], {
    chromiumExecutable: () => join(root, 'missing'),
    queryE2eDatabase: () => { queried = true },
  })
  assert.equal(queried, false)
  assert.equal(results.at(-1).status, 'FAIL')
  assert.match(results.at(-1).correction, /install chromium/)
})

test('storage preflight sends a signed HEAD to the E2E bucket and fails on refusal', async (t) => {
  const { root, check } = fixture(t)
  let status = 200
  const requests = []
  const server = createServer((request, response) => {
    requests.push([request.method, request.url, request.headers.authorization])
    response.writeHead(status).end()
  }).listen(0, '127.0.0.1')
  t.after(() => new Promise((done) => server.close(done)))
  writeFileSync(join(root, 'package.json'), '{"name":"fixture"}')
  await once(server, 'listening')
  const envPath = join(root, 'apps/api/.env')
  const endpoint = `http://127.0.0.1:${server.address().port}/storage`
  writeFileSync(envPath, readFileSync(envPath, 'utf8') + `S3_ENDPOINT=${endpoint}\nS3_BUCKET=carta-dev\nS3_ACCESS_KEY=fixture-key\nS3_SECRET_KEY=fixture-secret\n`)

  const accepted = await check(['storage'])
  assert.equal(formatResults(accepted).failed, 0)
  assert.equal(requests.length, 1)
  const [[method, path, authorization]] = requests
  assert.equal(method, 'HEAD')
  assert.equal(path, '/storage/carta-e2e')
  assert.match(authorization, /^AWS4-HMAC-SHA256 Credential=fixture-key\/\d{8}\/us-east-1\/s3\/aws4_request, SignedHeaders=host;x-amz-content-sha256;x-amz-date, Signature=[a-f0-9]{64}$/)

  status = 403
  const denied = await check(['storage'])
  assert.equal(formatResults(denied).failed, 1)
  assert.equal(denied.results.at(-1).check, 'e2e bucket carta-e2e')
})
