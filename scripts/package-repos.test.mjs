import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { syncSubtrees } from './package-repos.mjs'

function git(args, cwd) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
}

function initRepo(dir) {
  mkdirSync(dir, { recursive: true })
  git(['init', '-b', 'main'], dir)
  git(['config', 'user.name', 'Test'], dir)
  git(['config', 'user.email', 'test@example.com'], dir)
}

test('anchors and pulls upstream package updates into a fresh single-commit project while keeping local edits', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'carta-package-repos-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))

  const upstream = join(root, 'loom-upstream')
  const project = join(root, 'user-project')
  initRepo(upstream)
  initRepo(project)

  writeFileSync(join(upstream, 'index.ts'), 'export const version = 1\n')
  writeFileSync(join(upstream, 'theme.ts'), 'export const tone = "default"\n')
  git(['add', '-A'], upstream)
  git(['commit', '-m', 'upstream v1'], upstream)

  writeFileSync(join(upstream, 'index.ts'), 'export const version = 2\n')
  git(['add', '-A'], upstream)
  git(['commit', '-m', 'upstream v2'], upstream)

  mkdirSync(join(project, 'packages/loom'), { recursive: true })
  writeFileSync(join(project, 'README.md'), '# My app\n')
  writeFileSync(join(project, 'packages/loom/index.ts'), 'export const version = 1\n')
  writeFileSync(join(project, 'packages/loom/theme.ts'), 'export const tone = "default"\n')
  git(['add', '-A'], project)
  git(['commit', '-m', 'Initial commit from Carta'], project)

  writeFileSync(join(project, 'packages/loom/theme.ts'), 'export const tone = "brand"\n')
  git(['add', '-A'], project)
  git(['commit', '-m', 'local-patch: customize theme'], project)

  const pkgList = [{ dir: 'packages/loom', remote: upstream, remoteName: 'pkg-loom' }]
  syncSubtrees('pull', { cwd: project, packageList: pkgList })

  assert.equal(readFileSync(join(project, 'packages/loom/index.ts'), 'utf8'), 'export const version = 2\n')
  assert.equal(readFileSync(join(project, 'packages/loom/theme.ts'), 'utf8'), 'export const tone = "brand"\n')

  writeFileSync(join(upstream, 'index.ts'), 'export const version = 3\n')
  git(['add', '-A'], upstream)
  git(['commit', '-m', 'upstream v3'], upstream)

  syncSubtrees('pull', { cwd: project, packageList: pkgList })

  assert.equal(readFileSync(join(project, 'packages/loom/index.ts'), 'utf8'), 'export const version = 3\n')
  assert.equal(readFileSync(join(project, 'packages/loom/theme.ts'), 'utf8'), 'export const tone = "brand"\n')
  assert.equal(git(['status', '--short'], project), '')
})

test('succeeds as a no-op when a fresh project is already at the upstream tip', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'carta-package-repos-noop-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))

  const upstream = join(root, 'loom-upstream')
  const project = join(root, 'user-project')
  initRepo(upstream)
  initRepo(project)

  writeFileSync(join(upstream, 'index.ts'), 'export const version = 1\n')
  git(['add', '-A'], upstream)
  git(['commit', '-m', 'upstream v1'], upstream)

  mkdirSync(join(project, 'packages/loom'), { recursive: true })
  writeFileSync(join(project, 'packages/loom/index.ts'), 'export const version = 1\n')
  git(['add', '-A'], project)
  git(['commit', '-m', 'Initial commit from Carta'], project)

  const pkgList = [{ dir: 'packages/loom', remote: upstream, remoteName: 'pkg-loom' }]
  syncSubtrees('pull', { cwd: project, packageList: pkgList })

  assert.equal(readFileSync(join(project, 'packages/loom/index.ts'), 'utf8'), 'export const version = 1\n')
  assert.equal(git(['status', '--short'], project), '')
})

test('fails clearly when no upstream commit matches the starting package tree', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'carta-package-repos-miss-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))

  const upstream = join(root, 'loom-upstream')
  const project = join(root, 'user-project')
  initRepo(upstream)
  initRepo(project)

  writeFileSync(join(upstream, 'index.ts'), 'export const version = 99\n')
  git(['add', '-A'], upstream)
  git(['commit', '-m', 'upstream v99'], upstream)

  mkdirSync(join(project, 'packages/loom'), { recursive: true })
  writeFileSync(join(project, 'packages/loom/index.ts'), 'export const version = 1\n')
  git(['add', '-A'], project)
  git(['commit', '-m', 'Initial commit from Carta'], project)

  const pkgList = [{ dir: 'packages/loom', remote: upstream, remoteName: 'pkg-loom' }]
  assert.throws(
    () => syncSubtrees('pull', { cwd: project, packageList: pkgList }),
    /No matching upstream commit found in pkg-loom\/main for packages\/loom/,
  )
})
