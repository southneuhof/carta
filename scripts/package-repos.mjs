import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
export const defaultBranch = 'main'
export const packages = [
  { dir: 'packages/loom', remote: 'https://github.com/southneuhof/loom.git', remoteName: 'pkg-loom' },
  { dir: 'packages/sprindle', remote: 'https://github.com/southneuhof/sprindle.git', remoteName: 'pkg-sprindle' },
]

export function runGit(args, { cwd = repoRoot, inherit = false } = {}) {
  const output = execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    stdio: inherit ? 'inherit' : ['ignore', 'pipe', 'pipe'],
  })
  return typeof output === 'string' ? output.trim() : ''
}

export function ensureClean(cwd = repoRoot) {
  if (runGit(['status', '--short'], { cwd })) throw new Error('Working tree must be clean before syncing package branches.')
}

export function ensureRemote({ remoteName, remote }, cwd = repoRoot) {
  if (!runGit(['remote'], { cwd }).split('\n').includes(remoteName)) runGit(['remote', 'add', remoteName, remote], { cwd, inherit: true })
  else if (runGit(['remote', 'get-url', remoteName], { cwd }) !== remote) runGit(['remote', 'set-url', remoteName, remote], { cwd, inherit: true })
}

function remoteRefs(cwd, ...args) {
  try {
    return runGit(['ls-remote', '--exit-code', ...args], { cwd })
  } catch (error) {
    if (error.status === 2) return ''
    throw error
  }
}

export function sourceBranch(pkg, cwd = repoRoot) {
  const preferred = pkg.branch ?? defaultBranch
  if (remoteRefs(cwd, '--heads', pkg.remote, `refs/heads/${preferred}`)) return preferred
  return pkg.branch ? undefined : remoteRefs(cwd, '--symref', pkg.remote, 'HEAD').match(/^ref: refs\/heads\/([^\s]+)\s+HEAD$/m)?.[1]
}

function hasSubtreeHistory(dir, cwd) {
  return Boolean(runGit(['log', '-1', `--grep=^git-subtree-dir: ${dir}$`, '--format=%H'], { cwd }))
}

function findMatchingUpstreamCommit(dir, remoteRef, cwd) {
  const upstreamByTree = new Map()
  for (const line of runGit(['log', '--format=%H %T', remoteRef], { cwd }).split('\n')) {
    if (!line) continue
    const [sha, tree] = line.split(' ')
    if (sha && tree && !upstreamByTree.has(tree)) upstreamByTree.set(tree, sha)
  }

  for (const commit of runGit(['rev-list', '--reverse', 'HEAD', '--', dir], { cwd }).split('\n')) {
    if (!commit) continue
    let tree = ''
    try {
      tree = runGit(['rev-parse', `${commit}:${dir}`], { cwd })
    } catch {
      continue
    }
    const matched = upstreamByTree.get(tree)
    if (matched) return matched
  }
  return undefined
}

function anchorSubtree(dir, remoteName, branch, cwd) {
  runGit(['fetch', remoteName, branch], { cwd, inherit: true })
  const remoteRef = `${remoteName}/${branch}`
  const matched = findMatchingUpstreamCommit(dir, remoteRef, cwd)
  if (!matched) {
    throw new Error(`No matching upstream commit found in ${remoteRef} for ${dir}. Push or sync ${dir} upstream before pulling.`)
  }

  const squashMessage = `Squashed '${dir}/' content from commit ${matched.slice(0, 7)}\n\ngit-subtree-dir: ${dir}\ngit-subtree-split: ${matched}\n`
  const squashCommit = runGit(['commit-tree', `${matched}^{tree}`, '-m', squashMessage], { cwd })
  const head = runGit(['rev-parse', 'HEAD'], { cwd })
  const anchorMessage = `Merge commit '${squashCommit}' as '${dir}'\n`
  const anchorCommit = runGit(['commit-tree', `${head}^{tree}`, '-p', head, '-p', squashCommit, '-m', anchorMessage], { cwd })
  runGit(['reset', '--hard', anchorCommit], { cwd })
}

export function syncSubtrees(mode, { cwd = repoRoot, packageList = packages } = {}) {
  ensureClean(cwd)
  for (const pkg of packageList) {
    ensureRemote(pkg, cwd)
    if (mode === 'add' && existsSync(join(cwd, pkg.dir, 'package.json'))) {
      console.log(`ok ${pkg.dir} already present`)
      continue
    }
    const branch = sourceBranch(pkg, cwd)
    if (!branch) {
      console.log(`skip ${pkg.dir} because no source branch exists`)
      continue
    }
    if (mode === 'pull' && existsSync(join(cwd, pkg.dir)) && !hasSubtreeHistory(pkg.dir, cwd)) {
      console.log(`anchor ${pkg.dir} from ${pkg.remoteName}#${branch}`)
      anchorSubtree(pkg.dir, pkg.remoteName, branch, cwd)
    }
    console.log(`${mode} ${pkg.dir} from ${pkg.remoteName}#${branch}`)
    runGit(['subtree', mode, `--prefix=${pkg.dir}`, pkg.remoteName, branch, '--squash'], { cwd, inherit: true })
  }
}

export function printStatus({ cwd = repoRoot, packageList = packages } = {}) {
  for (const pkg of packageList) {
    const changed = runGit(['--no-optional-locks', 'status', '--short', '--', pkg.dir], { cwd }).split('\n').filter(Boolean).length
    const last = runGit(['log', '-1', '--format=%h %s', '--', pkg.dir], { cwd }) || 'untracked in history'
    console.log(`${pkg.dir} | branch=${sourceBranch(pkg, cwd) ?? 'missing'} | changes=${changed} | last=${last}`)
  }
}

const actions = {
  bootstrap: () => syncSubtrees('add'),
  pull: () => syncSubtrees('pull'),
  status: () => printStatus(),
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const command = process.argv[2]
  if (!command || !actions[command]) throw new Error(`Usage: node scripts/package-repos.mjs <${Object.keys(actions).join('|')}>`)
  actions[command]()
}
