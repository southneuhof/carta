import { strict as assert } from 'node:assert'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test, afterEach } from 'node:test'
import { checkTestTarget, formatResults, parseNeeds, preflight, redactSecrets, setupLocal, setupPairs } from './local-environment.mjs'

const roots = []
const sha256 = (path) => createHash('sha256').update(readFileSync(path)).digest('hex')

function fixtureRoot() {
  const root = mkdtempSync(join(tmpdir(), 'carta-local-env-'))
  roots.push(root)
  writeFileSync(join(root, 'package.json'), '{"name":"fixture"}')
  mkdirSync(join(root, 'apps/api'), { recursive: true })
  mkdirSync(join(root, 'apps/web'), { recursive: true })
  writeFileSync(join(root, 'apps/api/.env.example'), 'API_PORT=5180\nDATABASE_URL=postgresql://postgres:postgres@localhost:5432/carta\nBETTER_AUTH_SECRET=replace-with-at-least-32-random-characters\nBETTER_AUTH_URL=http://localhost:5180\nAPP_ORIGIN=http://localhost:5181\n')
  writeFileSync(join(root, 'apps/web/.env.example'), 'VITE_API_URL=http://localhost:5180\nWEB_PORT=5181\n')
  writeFileSync(join(root, 'apps/api/.env.test.example'), 'DATABASE_URL=postgresql://postgres:postgres@localhost:5432/carta_api_test\nCARTA_DATABASE_PURPOSE=test\nCARTA_TEST_DATABASE_NAME=carta_api_test\n')
  writeFileSync(join(root, 'apps/api/.env.e2e.example'), 'DATABASE_URL=postgresql://postgres:postgres@localhost:5432/carta_e2e\nCARTA_DATABASE_PURPOSE=e2e\nCARTA_E2E_DATABASE_NAME=carta_e2e\nS3_BUCKET=carta-e2e\n')
  return root
}

afterEach(() => { for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true }) })

test('setup creates four files, replaces only the API secret placeholder, and never overwrites existing files', () => {
  const root = fixtureRoot()
  const first = setupLocal({ root, createSecret: () => 'created-secret-value' })
  assert.deepEqual(first.created.sort(), ['apps/api/.env', 'apps/api/.env.e2e', 'apps/api/.env.test', 'apps/web/.env'])
  const apiEnv = readFileSync(join(root, 'apps/api/.env'), 'utf8')
  assert.ok(apiEnv.includes('created-secret-value') && !apiEnv.includes('replace-with-at-least-32-random-characters'))
  for (const [, dest] of setupPairs().filter(([, d]) => d !== 'apps/api/.env')) {
    assert.ok(!readFileSync(join(root, dest), 'utf8').includes('created-secret-value'))
  }
  writeFileSync(join(root, 'apps/api/.env'), 'API_PORT=5180\nDATABASE_URL=postgresql://custom@localhost:5432/custom\n')
  const sentinel = sha256(join(root, 'apps/api/.env'))
  const second = setupLocal({ root, createSecret: () => 'second-secret' })
  assert.deepEqual(second.created, [])
  assert.equal(sha256(join(root, 'apps/api/.env')), sentinel)
})

test('unknown and duplicate --needs values fail', () => {
  assert.throws(() => parseNeeds(['--needs', 'api,unknown']), /Unknown --needs/)
  assert.throws(() => parseNeeds(['--needs=api,api']), /Duplicate/)
  assert.throws(() => parseNeeds(['--bogus']), /Unknown argument/)
})

test('test and E2E targets cannot equal the development database', async () => {
  const root = fixtureRoot()
  setupLocal({ root, createSecret: () => 'x'.repeat(64) })
  writeFileSync(join(root, 'apps/api/.env.test'), 'DATABASE_URL=postgresql://postgres:postgres@localhost:5432/carta\nCARTA_DATABASE_PURPOSE=test\nCARTA_TEST_DATABASE_NAME=carta\n')
  assert.throws(() => checkTestTarget({ apiRoot: join(root, 'apps/api'), env: {} }), /distinct/)
  writeFileSync(join(root, 'apps/api/.env.e2e'), 'DATABASE_URL=postgresql://e2e@127.0.0.1/carta\nCARTA_DATABASE_PURPOSE=e2e\nCARTA_E2E_DATABASE_NAME=carta\nS3_BUCKET=carta-e2e\n')
  const result = await preflight(['browser'], { root, env: {} })
  assert.deepEqual(result.results, [{
    status: 'FAIL',
    purpose: 'browser',
    check: 'e2e target',
    correction: 'The e2e target must be distinct from the development database in .env.',
  }])
})

test('preflight passes api/web without running servers, handles DB failures safely without leaking secrets, and passes matching DB probes', async () => {
  const root = fixtureRoot()
  setupLocal({ root, createSecret: () => 'x'.repeat(64) })
  mkdirSync(join(root, 'apps/api/node_modules'), { recursive: true })
  const secretUrl = 'postgresql://admin:s3cret-value@localhost:5432/carta_api_test'
  writeFileSync(join(root, 'apps/api/.env.test'), `DATABASE_URL=${secretUrl}\nCARTA_DATABASE_PURPOSE=test\nCARTA_TEST_DATABASE_NAME=carta_api_test\n`)
  const failedRun = await preflight(['api', 'web', 'test'], {
    root,
    env: {},
    probes: { queryDatabase: async () => { throw new Error(secretUrl) } },
  })
  const { text, failed } = formatResults(failedRun)
  assert.ok(failed > 0 && !text.includes('s3cret-value'))
  assert.equal(redactSecrets(`DATABASE_URL=${secretUrl}`).includes('s3cret-value'), false)
  assert.equal(failedRun.results.find((r) => r.purpose === 'api').status, 'PASS')
  assert.equal(failedRun.results.find((r) => r.purpose === 'web').status, 'PASS')
  assert.match(failedRun.results.find((r) => r.purpose === 'test' && r.status === 'FAIL').correction, /db:migrate:test/)

  const mismatched = await preflight(['test'], { root, env: {}, probes: { queryDatabase: async () => 'other-database' } })
  assert.equal(mismatched.results.at(-1).status, 'FAIL')
  assert.match(mismatched.results.at(-1).correction, /point apps\/api\/\.env\.test/)

  let received = null
  const matched = await preflight(['test'], {
    root,
    env: {},
    probes: { queryDatabase: async (probe) => { received = probe; return 'carta_api_test' } },
  })
  assert.equal(matched.results.at(-1).status, 'PASS')
  assert.equal(matched.results.at(-1).check, 'connected database carta_api_test')
  assert.equal(received?.connectionString, secretUrl)
})

test('storage preflight sends a signed HEAD to the E2E bucket and fails on refusal', async (t) => {
  const root = fixtureRoot()
  setupLocal({ root })
  let status = 200
  const requests = []
  const server = createServer((req, res) => { requests.push([req.method, req.url, req.headers.authorization]); res.writeHead(status).end() }).listen(0, '127.0.0.1')
  t.after(() => new Promise((done) => server.close(done)))
  await once(server, 'listening')
  const envPath = join(root, 'apps/api/.env')
  writeFileSync(envPath, `${readFileSync(envPath, 'utf8')}S3_ENDPOINT=http://127.0.0.1:${server.address().port}/storage\nS3_BUCKET=carta-dev\nS3_ACCESS_KEY=fixture-key\nS3_SECRET_KEY=fixture-secret\n`)

  assert.equal(formatResults(await preflight(['storage'], { root, env: {} })).failed, 0)
  assert.equal(requests.length, 1)
  assert.deepEqual(requests[0].slice(0, 2), ['HEAD', '/storage/carta-e2e'])
  assert.match(requests[0][2], /^AWS4-HMAC-SHA256 Credential=fixture-key\/\d{8}\/us-east-1\/s3\/aws4_request, SignedHeaders=host;x-amz-content-sha256;x-amz-date, Signature=[a-f0-9]{64}$/)

  status = 403
  const denied = await preflight(['storage'], { root, env: {} })
  assert.equal(formatResults(denied).failed, 1)
  assert.equal(denied.results.at(-1).check, 'e2e bucket carta-e2e')
})
