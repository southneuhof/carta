import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const verifier = fileURLToPath(new URL('./verify-module.mjs', import.meta.url))

function run(t, args, { stageSize = 0, failure, changes, committed = [] } = {}) {
  const cwd = mkdtempSync(join(tmpdir(), 'verify-module-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  const bin = join(cwd, 'bin')
  mkdirSync(bin)
  if (changes) {
    const git = (...args) => {
      const result = spawnSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', ...args], { cwd, encoding: 'utf8' })
      assert.equal(result.status, 0, result.stderr)
    }
    const put = (file) => {
      const path = join(cwd, file)
      mkdirSync(dirname(path), { recursive: true })
      writeFileSync(path, '')
    }
    git('init', '--quiet')
    writeFileSync(join(cwd, '.git/info/exclude'), '/bin/\n')
    if (committed.length) {
      git('commit', '--quiet', '--allow-empty', '-m', 'Base')
      git('branch', 'verify-base')
      git('branch', '--set-upstream-to=verify-base')
      committed.forEach(put)
      git('add', '--', ...committed)
      git('commit', '--quiet', '-m', 'Change API')
    }
    changes.forEach(put)
  }
  const callsPath = join(bin, 'calls.jsonl')
  const command = join(bin, 'pnpm')
  writeFileSync(command, `#!/usr/bin/env node
const { appendFileSync, readFileSync } = require('node:fs')
const { setTimeout: delay } = require('node:timers/promises')
const args = process.argv.slice(2)
const callsPath = process.env.VERIFY_CALLS
const { CARTA_TEST_ROUTES_READY, CARTA_SKIP_ROUTES_BUILD } = process.env
appendFileSync(callsPath, JSON.stringify({ args, reuseTest: CARTA_TEST_ROUTES_READY, reuseWeb: CARTA_SKIP_ROUTES_BUILD }) + '\\n')
if (args[2] && args[2] === process.env.VERIFY_FAILURE) {
  console.error('API could not build')
  process.exitCode = 3
} else if (args[0] !== 'run' && args[2] !== 'routes:compile') {
  waitForChecks()
}
async function waitForChecks() {
  const deadline = Date.now() + 4000
  while (${stageSize} > 0 && readFileSync(callsPath, 'utf8').trim().split('\\n').length < ${stageSize} + 3) {
    if (Date.now() >= deadline) {
      console.error('The remaining checks did not start while this check was running.')
      process.exitCode = 4
      return
    }
    await delay(20)
  }
  if (args[2] !== 'lint') return
  console.log('  3:7  warning  Review this native control against DESIGN.md#controls-and-values.  vue/no-restricted-syntax')
  console.log('  5:7  warning  Review this native control against DESIGN.md#controls-and-values  vue/no-restricted-syntax')
  console.log('  9:7  warning  Review this slot override.  vue/no-restricted-syntax')
  console.log('  2:1  error    Review this native control against DESIGN.md#controls-and-values.  vue/no-restricted-syntax')
}
`, { mode: 0o755 })
  const result = spawnSync(process.execPath, [verifier, ...args], {
    cwd,
    env: {
      ...process.env,
      PATH: bin + delimiter + process.env.PATH,
      GIT_CEILING_DIRECTORIES: dirname(cwd),
      VERIFY_CALLS: callsPath,
      VERIFY_FAILURE: failure,
    },
    encoding: 'utf8',
    timeout: 12_000,
  })
  assert.ifError(result.error)
  const launches = readFileSync(callsPath, 'utf8').trim().split('\n').map((line) => JSON.parse(line))
  return { ...result, calls: launches.map(({ args }) => args), launches, logs: join(cwd, '.local/verification/verify-module') }
}

test('prepares routes once, runs the selected checks in parallel, and reports failures', (t) => {
  const runResult = run(t, ['--fast', '--concurrency', '4', '--api-test', 'src/auth spec.ts', '--web-test', 'roles.spec.ts'], { stageSize: 4, failure: 'build:production' })
  assert.equal(runResult.status, 1)
  const preparation = runResult.calls.filter((args) => ['routes:compile', 'build:production'].includes(args[2]))
  assert.deepEqual(preparation, [
    ['--filter', '@southneuhof/api', 'routes:compile'],
    ['--filter', '@southneuhof/api', 'build:production'],
  ])
  assert.deepEqual(runResult.calls.filter((args) => !preparation.includes(args)).map(JSON.stringify).sort(), [
    ['--filter', '@southneuhof/api', 'test:focused', '--', 'src/auth spec.ts'],
    ['--filter', '@southneuhof/framework-web', 'type-check'],
    ['--filter', '@southneuhof/framework-web', 'lint'],
    ['--filter', '@southneuhof/framework-web', 'test:focused', '--', 'roles.spec.ts'],
    ['run', 'check:surface-architecture'],
  ].map(JSON.stringify).sort())
  assert.equal(runResult.launches.find(({ args }) => args[2] === 'test:focused' && args[1] === '@southneuhof/api').reuseTest, '1')
  assert.equal(runResult.launches.find(({ args }) => args[2] === 'type-check').reuseWeb, '1')
  assert.match(runResult.stdout, /api-build\s+FAIL \(3\)/)
  assert.match(runResult.stdout, /Step\s+Result\s+Log[\s\S]+api-build \(last 12 lines\)\nAPI could not build/)
  assert.match(runResult.stdout, /native-control warnings: 2\b/)
  assert.match(readFileSync(join(runResult.logs, 'web-lint.log'), 'utf8'), /Review this slot override/)
})

test('fail-fast skips subsequent steps without running them', (t) => {
  const result = run(t, ['--fail-fast'], { failure: 'routes:compile' })
  assert.equal(result.status, 1)
  assert.deepEqual(result.calls.map((args) => args[2]), ['routes:compile'])
  assert.match(result.stdout, /web-lint\s+SKIP/)
  assert.equal(existsSync(join(result.logs, 'web-lint.log')), false)
})

test('a failed compile blocks API tests and preserves the independent web checks', (t) => {
  const result = run(t, ['--fast', '--concurrency', '1'], { failure: 'routes:compile' })
  assert.equal(result.status, 1)
  assert.match(result.stdout, /api-test\s+SKIP/)
  assert.ok(result.calls.some((args) => args[2] === 'type-check'))
  assert.ok(!result.calls.some((args) => args[2] === 'test'))
})

const apiSteps = ['routes:compile', 'build:production', 'test']
const webChecks = ['type-check', 'check:surface-architecture', 'lint']
const webSteps = ['type-check', 'test:unit', 'check:surface-architecture', 'lint']
const allSteps = [...apiSteps, ...webSteps]

test('includes committed API changes and uncommitted web changes in changed scope', (t) => {
  const result = run(t, ['--scope', 'changed', '--concurrency', '1'], {
    committed: ['apps/api/src/routes/new.ts'], changes: ['apps/web/new.vue'],
  })
  assert.equal(result.status, 0, result.stdout + result.stderr)
  assert.deepEqual(result.calls.map((call) => call.at(-1)), allSteps)
})

for (const [args, changes, steps] of [
  [['--scope', 'web'], undefined, webSteps],
  [['--scope', 'web', '--fast'], undefined, webChecks],
  [['--scope', 'api'], undefined, apiSteps],
  [['--scope', 'api', '--skip-api-test'], undefined, apiSteps.slice(0, 2)],
  [['--scope', 'changed'], ['apps/web/new file.vue'], webSteps],
  [['--scope', 'changed'], ['apps/api/new.ts'], apiSteps],
  [['--scope', 'changed'], ['apps/web/new.vue', 'packages/sdk/shared.ts'], allSteps],
  [['--scope', 'changed'], undefined, allSteps],
]) {
  test(`selects checks for ${args.join(' ')} with ${changes?.join(', ') ?? 'no Git repository'}`, (t) => {
    const result = run(t, [...args, '--concurrency', '1'], { changes })
    assert.equal(result.status, 0, result.stdout + result.stderr)
    assert.deepEqual(result.calls.map((call) => call.at(-1)), steps)
    if (steps.includes('type-check')) assert.equal(result.launches.find(({ args }) => args[2] === 'type-check').reuseWeb, '1')
  })
}
