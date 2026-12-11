import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const guard = new URL('./ensure-routes-contract.mjs', import.meta.url)
const generator = fileURLToPath(new URL('../../../packages/sprindle/tooling/build.mjs', import.meta.url))

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'carta-routes-contract-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const api = join(root, 'apps/api')
  const web = join(root, 'apps/web')
  mkdirSync(join(api, 'src/routes/health'), { recursive: true })
  mkdirSync(join(web, 'scripts'), { recursive: true })
  writeFileSync(join(root, 'pnpm-workspace.yaml'), 'packages: [apps/*]\n')
  writeFileSync(join(api, 'package.json'), JSON.stringify({ name: '@southneuhof/api', scripts: { 'routes:build': `node "${generator}"` } }))
  writeFileSync(join(api, 'src/routes/health/+server.ts'), 'export const GET = {}\n')
  copyFileSync(guard, join(web, 'scripts/ensure-routes-contract.mjs'))

  return {
    api,
    run: () =>
      spawnSync(process.execPath, ['scripts/ensure-routes-contract.mjs'], {
        cwd: web,
        encoding: 'utf8',
        env: { ...process.env, PNPM_CONFIG_VERIFY_DEPS_BEFORE_RUN: 'false' },
      }),
  }
}

test('generates the API contract and refreshes it when a route moves', (t) => {
  const { api, run } = fixture(t)
  const contract = join(api, '.sprindle/routes.ts')
  const initial = run()
  assert.equal(initial.status, 0, initial.stdout + initial.stderr)
  assert.match(readFileSync(contract, 'utf8'), /httpPath: "\/health"/)
  assert.match(readFileSync(join(api, '.sprindle/types/src/routes/health/$types.d.ts'), 'utf8'), /export type Scope/)

  renameSync(join(api, 'src/routes/health'), join(api, 'src/routes/status'))
  const moved = run()
  assert.equal(moved.status, 0, moved.stdout + moved.stderr)
  const source = readFileSync(contract, 'utf8')
  assert.match(source, /httpPath: "\/status"/)
  assert.doesNotMatch(source, /httpPath: "\/health"/)
})

test('reports generation errors even if a previous contract exists', (t) => {
  const { api, run } = fixture(t)
  const initial = run()
  assert.equal(initial.status, 0, initial.stdout + initial.stderr)
  renameSync(join(api, 'src/routes/health'), join(api, 'src/routes/[invalid'))
  const invalid = run()
  assert.equal(invalid.status, 1, invalid.stdout + invalid.stderr)
  assert.match(invalid.stderr, /invalid route segment/)
  assert.match(invalid.stderr, /routes-contract: routes:build failed/)
})
