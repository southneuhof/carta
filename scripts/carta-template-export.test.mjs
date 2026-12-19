import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')

function exportWorktree(t) {
  const dir = mkdtempSync(join(tmpdir(), 'carta-template-export-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const archive = join(dir, 'export.tar')
  const out = join(dir, 'tree')
  execFileSync('git', ['archive', '--worktree-attributes', '--format=tar', '--output', archive, 'HEAD'], { cwd: repoRoot })
  execFileSync('mkdir', ['-p', out])
  execFileSync('tar', ['-xf', archive, '-C', out])
  const entries = execFileSync('tar', ['-tf', archive], { encoding: 'utf8' }).trim().split('\n').filter(Boolean)
  return { out, entries }
}

test('git archive omits Carta maintainer files, secrets, mocks, and removed workspace packages', (t) => {
  const { out, entries } = exportWorktree(t)

  const forbidden = [
    '.gitattributes',
    '.env.neon',
    '.impeccable/',
    'apps/web/.impeccable/',
    'apps/carta-site/',
    'packages/spool/',
    '.github/workflows/carta-',
    'scripts/carta-',
  ]
  for (const prefix of forbidden) {
    assert.deepEqual(
      entries.filter((entry) => entry === prefix || entry.startsWith(prefix)),
      [],
      `Expected archive to exclude ${prefix}`,
    )
  }

  assert.ok(entries.includes('apps/api/package.json'))
  assert.ok(entries.includes('apps/web/package.json'))
  assert.ok(entries.includes('packages/loom/package.json'))
  assert.ok(entries.includes('packages/sprindle/package.json'))
  assert.ok(entries.includes('scripts/update-carta.mjs'))
  assert.ok(entries.includes('pnpm-lock.yaml'))
  assert.ok(!entries.includes('scripts/package-repos.mjs'))

  const workflowsDir = join(out, '.github/workflows')
  const workflows = readdirSync(workflowsDir)
  assert.ok(workflows.length > 0)
  for (const file of workflows) {
    const content = readFileSync(join(workflowsDir, file), 'utf8')
    assert.doesNotMatch(content, /GH_PACKAGES_TOKEN/, `${file} must not require Carta maintainer secrets`)
    assert.doesNotMatch(content, /southneuhof\/skills/, `${file} must not push to southneuhof/skills`)
    assert.doesNotMatch(content, /carta-push-packages/, `${file} must not invoke Carta push scripts`)
  }

  const rootPkg = JSON.parse(readFileSync(join(out, 'package.json'), 'utf8'))
  assert.equal(rootPkg.scripts['packages:push'], undefined)
  assert.equal(rootPkg.scripts['push:all'], undefined)
})
