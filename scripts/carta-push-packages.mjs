import { execFileSync } from 'node:child_process'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const defaultBranch = 'main'
const packages = [
  { dir: 'packages/loom', remote: 'https://github.com/southneuhof/loom.git', remoteName: 'pkg-loom' },
  { dir: 'packages/sprindle', remote: 'https://github.com/southneuhof/sprindle.git', remoteName: 'pkg-sprindle' },
]

function runGit(args, inherit = false) {
  const output = execFileSync('git', args, {
    cwd: repoRoot,
    encoding: 'utf8',
    stdio: inherit ? 'inherit' : ['ignore', 'pipe', 'pipe'],
  })
  return typeof output === 'string' ? output.trim() : ''
}

function ensureClean() {
  if (runGit(['status', '--short'])) throw new Error('Working tree must be clean before syncing package branches.')
}

function ensureRemote({ remoteName, remote }) {
  if (!runGit(['remote']).split('\n').includes(remoteName)) runGit(['remote', 'add', remoteName, remote], true)
  else if (runGit(['remote', 'get-url', remoteName]) !== remote) runGit(['remote', 'set-url', remoteName, remote], true)
}

function pushPackages() {
  ensureClean()
  for (const pkg of packages) {
    ensureRemote(pkg)
    const branch = pkg.branch ?? defaultBranch
    console.log(`split ${pkg.dir}`)
    const splitSha = runGit(['subtree', 'split', `--prefix=${pkg.dir}`])
    console.log(`push ${pkg.dir} to ${pkg.remoteName}#${branch}`)
    runGit(['push', pkg.remoteName, `${splitSha}:refs/heads/${branch}`], true)
  }
}

const actions = {
  push: pushPackages,
  'push-all'() {
    pushPackages()
    const branch = runGit(['branch', '--show-current'])
    if (!branch) throw new Error('Cannot push the mirror repo from a detached HEAD.')
    console.log(`push repo branch ${branch}`)
    runGit(['push', 'origin', branch], true)
  },
}

const command = process.argv[2]
if (!command || !actions[command]) throw new Error(`Usage: node scripts/carta-push-packages.mjs <${Object.keys(actions).join('|')}>`)
actions[command]()
