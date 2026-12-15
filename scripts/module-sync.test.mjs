import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { planSteps } from './module-sync.mjs'

const contract = ['contract:build', ['--filter', '@southneuhof/api', 'contract:build']]
const routes = ['routes:generate', ['--filter', '@southneuhof/framework-web', 'routes:generate']]
const refresh = ['db:migrate', 'db:migrate:test', 'db:seed', 'db:seed:test'].map((name) => [name, ['--filter', '@southneuhof/api', name]])

test('plans contract, database, and migration generation steps in order', () => {
  const generate = ['db:generate', ['--filter', '@southneuhof/api', 'exec', 'drizzle-kit', 'generate', '--name', 'add-field']]
  assert.deepEqual(planSteps([]), [contract, routes])
  assert.deepEqual(planSteps(['--db']), [...refresh, contract, routes])
  assert.deepEqual(planSteps(['--generate', 'add-field']), [generate, ...refresh, contract, routes])
  assert.deepEqual(planSteps(['--', '--generate', 'add-field', '--db', '--skip-db']), [generate, contract, routes])
  assert.throws(() => planSteps(['--generate', '  ']), /Give a nonempty name for --generate/)
})

test('stops after a failed migration and prints the last 35 diagnostic lines', (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'module-sync-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  writeFileSync(join(cwd, 'pnpm'), `#!/usr/bin/env node
const { appendFileSync } = require('node:fs'), command = process.argv.at(-1)
appendFileSync('calls', command + '\\n')
if (command === 'db:migrate:test') {
  for (let i = 1; i <= 38; i++) console.error('Database diagnostic ' + i)
  console.error('ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL Command failed\\n[ELIFECYCLE] Command failed with exit code 3')
  process.exitCode = 3
}
`, { mode: 0o755 })
  const result = spawnSync(process.execPath, [fileURLToPath(new URL('./module-sync.mjs', import.meta.url)), '--db'], {
    cwd, env: { ...process.env, PATH: cwd + delimiter + process.env.PATH }, encoding: 'utf8', timeout: 5000,
  })
  assert.ifError(result.error)
  assert.equal(result.status, 3)
  assert.match(result.stdout, /^\[pass \d+\.\ds\] db:migrate\n$/)
  assert.match(result.stderr, /^\[fail \d+\.\ds\] db:migrate:test\n/)
  assert.deepEqual(result.stderr.trimEnd().split('\n').slice(1), Array.from({ length: 35 }, (_, i) => `Database diagnostic ${i + 4}`))
  assert.equal(readFileSync(join(cwd, 'calls'), 'utf8'), 'db:migrate\ndb:migrate:test\n')
})
