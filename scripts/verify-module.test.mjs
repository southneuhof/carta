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
    const git = (...a) => assert.equal(spawnSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', ...a], { cwd, encoding: 'utf8' }).status, 0)
    const put = (f) => { mkdirSync(dirname(join(cwd, f)), { recursive: true }); writeFileSync(join(cwd, f), '') }
    git('init', '--quiet')
    writeFileSync(join(cwd, '.git/info/exclude'), '/bin/\n')
    if (committed.length) {
      git('commit', '--quiet', '--allow-empty', '-m', 'Base'); git('branch', 'verify-base'); git('branch', '--set-upstream-to=verify-base')
      committed.forEach(put); git('add', '--', ...committed); git('commit', '--quiet', '-m', 'Change API')
    }
    changes.forEach(put)
  }
  const callsPath = join(bin, 'calls.jsonl')
  writeFileSync(join(bin, 'pnpm'), `#!/usr/bin/env node
const { appendFileSync, readFileSync } = require('node:fs'), { setTimeout: delay } = require('node:timers/promises')
const args = process.argv.slice(2), callsPath = process.env.VERIFY_CALLS
appendFileSync(callsPath, JSON.stringify(args) + '\\n')
if (args.includes(process.env.VERIFY_FAILURE)) {
  for (let i = 1; i <= 38; i++) console.error('Compiler diagnostic ' + i)
  console.error('ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL Command failed\\n[ELIFECYCLE] Command failed with exit code 3')
  process.exitCode = 3
} else if (args[0] === '--filter' && args[2] !== 'build') (async () => {
  const deadline = Date.now() + 4000
  while (${stageSize} > 0 && readFileSync(callsPath, 'utf8').trim().split('\\n').length < ${stageSize} + 2) {
    if (Date.now() >= deadline) { console.error('Checks did not overlap.'); process.exitCode = 4; return }
    await delay(20)
  }
  if (args[2] === 'lint') console.log('  3:7  warning  Review this native control against DESIGN.md#controls-and-values.  vue/no-restricted-syntax\\n  5:7  warning  Review this native control against DESIGN.md#controls-and-values  vue/no-restricted-syntax\\n  9:7  warning  Review this slot override.  vue/no-restricted-syntax\\n  2:1  error    Review this native control against DESIGN.md#controls-and-values.  vue/no-restricted-syntax')
})()
`, { mode: 0o755 })
  const result = spawnSync(process.execPath, [verifier, ...args], {
    cwd, encoding: 'utf8', timeout: 12_000,
    env: { ...process.env, PATH: bin + delimiter + process.env.PATH, GIT_CEILING_DIRECTORIES: dirname(cwd), VERIFY_CALLS: callsPath, VERIFY_FAILURE: failure },
  })
  assert.ifError(result.error)
  return { ...result, calls: readFileSync(callsPath, 'utf8').trim().split('\n').map((l) => JSON.parse(l)), logs: join(cwd, '.local/verification/verify-module') }
}

test('runs independent web checks in parallel after a failed API build and reports failures', (t) => {
  const result = run(t, ['--fast', '--concurrency', '3', '--api-test', 'src/auth spec.ts', '--web-test', 'roles.spec.ts'], { stageSize: 3, failure: '--filter=@southneuhof/api' })
  assert.equal(result.status, 1)
  assert.deepEqual(result.calls.map(JSON.stringify).sort(), [
    ['exec', 'turbo', 'run', 'build', '--filter=@southneuhof/api'], ['--filter', '@southneuhof/framework-web', 'type-check'],
    ['--filter', '@southneuhof/framework-web', 'lint'], ['--filter', '@southneuhof/api', 'lint'],
    ['--filter', '@southneuhof/framework-web', 'test:focused', '--', 'roles.spec.ts'], ['run', 'check:surface-architecture'],
  ].map(JSON.stringify).sort())
  assert.match(result.stdout, /api-test\s+SKIP/)
  assert.match(result.stdout, /api-build\s+FAIL \(3\)/)
  assert.match(result.stdout, /api-build \(last 35 lines\)\nCompiler diagnostic 4\n[\s\S]+Compiler diagnostic 38\n/)
  assert.doesNotMatch(result.stdout, /ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL|ELIFECYCLE/)
  assert.match(result.stdout, /native-control warnings: 2\b/)
  assert.match(readFileSync(join(result.logs, 'api-build.log'), 'utf8'), /ELIFECYCLE/)
})

test('fail-fast skips subsequent steps without running them', (t) => {
  const result = run(t, ['--fail-fast'], { failure: '--filter=@southneuhof/api' })
  assert.equal(result.status, 1)
  assert.deepEqual(result.calls, [['exec', 'turbo', 'run', 'build', '--filter=@southneuhof/api']])
  assert.match(result.stdout, /web-lint\s+SKIP/)
  assert.equal(existsSync(join(result.logs, 'web-lint.log')), false)
})

test('selects checks by scope, flags, committed and uncommitted changes', (t) => {
  const apiSteps = ['--filter=@southneuhof/api', 'test', 'lint']
  const webChecks = ['type-check', 'check:surface-architecture', 'lint']
  const webSteps = ['type-check', 'test:unit', 'check:surface-architecture', 'lint']
  const allSteps = [...apiSteps, ...webSteps]
  for (const [args, opts, expected] of [
    [['--scope', 'changed'], { committed: ['apps/api/src/routes/new.ts'], changes: ['apps/web/new.vue'] }, allSteps],
    [['--scope', 'web'], {}, ['build', ...webSteps]], [['--scope', 'web', '--fast'], {}, ['build', ...webChecks]],
    [['--scope', 'api'], {}, apiSteps], [['--scope', 'api', '--skip-api-test'], {}, [apiSteps[0], 'lint']],
    [['--scope', 'changed'], { changes: ['apps/web/new file.vue'] }, ['build', ...webSteps]],
    [['--scope', 'changed'], { changes: ['apps/api/new.ts'] }, apiSteps],
    [['--scope', 'changed'], { changes: ['apps/web/new.vue', 'packages/loom/shared.ts'] }, allSteps],
    [['--scope', 'changed'], {}, allSteps],
  ]) {
    const result = run(t, [...args, '--concurrency', '1'], opts)
    assert.equal(result.status, 0, result.stdout + result.stderr)
    assert.deepEqual(result.calls.map((c) => c.at(-1)), expected)
  }
})
