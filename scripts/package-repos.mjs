import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const packages = [['spool', 'carta'], ['loom'], ['sprindle'], ['utilities']].map(([id, branch]) => ({
  dir: `packages/${id}`, remote: `https://github.com/southneuhof/${id}.git`, remoteName: `pkg-${id}`, branch,
}))

const runGit = (args, capture = true) => {
  const out = execFileSync('git', args, { cwd: repoRoot, encoding: 'utf8', stdio: capture ? ['ignore', 'pipe', 'pipe'] : 'inherit' })
  return typeof out === 'string' ? out.trim() : ''
}
const ensureClean = () => { if (runGit(['status', '--short'])) throw new Error('Working tree must be clean before syncing package branches.') }
const ensureRemote = ({ remoteName, remote }) => {
  if (!runGit(['remote']).split('\n').includes(remoteName)) runGit(['remote', 'add', remoteName, remote], false)
  else if (runGit(['remote', 'get-url', remoteName]) !== remote) runGit(['remote', 'set-url', remoteName, remote], false)
}
const remoteRefs = (...args) => { try { return runGit(['ls-remote', '--exit-code', ...args]) } catch (e) { if (e.status === 2) return ''; throw e } }
const selectBranch = ({ remote, branch }) => {
  const preferred = branch ?? 'main'
  if (remoteRefs('--heads', remote, `refs/heads/${preferred}`)) return preferred
  return branch ? undefined : remoteRefs('--symref', remote, 'HEAD').match(/^ref: refs\/heads\/([^\s]+)\s+HEAD$/m)?.[1]
}

function syncSubtree(verb) {
  ensureClean()
  for (const pkg of packages) {
    ensureRemote(pkg)
    if (verb === 'add' && existsSync(join(repoRoot, pkg.dir, 'package.json'))) { console.log(`ok ${pkg.dir} already present`); continue }
    const branch = selectBranch(pkg)
    if (!branch) { console.log(`skip ${pkg.dir} because no source branch exists`); continue }
    console.log(`${verb} ${pkg.dir} from ${pkg.remoteName}#${branch}`)
    runGit(['subtree', verb, `--prefix=${pkg.dir}`, pkg.remoteName, branch, '--squash'], false)
  }
}

function pushPackages() {
  ensureClean()
  for (const pkg of packages) {
    ensureRemote(pkg)
    const branch = pkg.branch ?? 'main'
    console.log(`split ${pkg.dir}`)
    const sha = runGit(['subtree', 'split', `--prefix=${pkg.dir}`])
    console.log(`push ${pkg.dir} to ${pkg.remoteName}#${branch}`)
    runGit(['push', pkg.remoteName, `${sha}:refs/heads/${branch}`], false)
  }
}

const actions = {
  bootstrap: () => syncSubtree('add'),
  pull: () => syncSubtree('pull'),
  push: pushPackages,
  status: () => {
    for (const pkg of packages) {
      const changed = runGit(['--no-optional-locks', 'status', '--short', '--', pkg.dir]).split('\n').filter(Boolean).length
      const last = runGit(['log', '-1', '--format=%h %s', '--', pkg.dir]) || 'untracked in history'
      console.log(`${pkg.dir} | branch=${selectBranch(pkg) ?? 'missing'} | changes=${changed} | last=${last}`)
    }
  },
  'push-all': () => {
    pushPackages()
    const branch = runGit(['branch', '--show-current'])
    if (!branch) throw new Error('Cannot push the mirror repo from a detached HEAD.')
    console.log(`push repo branch ${branch}`)
    runGit(['push', 'origin', branch], false)
  },
}

const command = process.argv[2]
if (!command || !actions[command]) throw new Error(`Usage: node scripts/package-repos.mjs <${Object.keys(actions).join('|')}>`)
actions[command]()
