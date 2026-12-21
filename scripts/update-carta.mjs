import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

function resolveProjectRoot(cwd = process.cwd(), run = runCommandDefault) {
  return run('git', ['rev-parse', '--show-toplevel'], { cwd })
}
export const DEFAULT_REPOSITORY = 'https://github.com/southneuhof/carta.git'
export const DEFAULT_BRANCH = 'main'
export const METADATA_FILE = '.carta.json'
const STATE_FILE = 'carta-update-state.json'

export const APP_OWNED_PATHS = [
  '.carta.json',
  'pnpm-lock.yaml',
  'README.md',
  'CONTEXT.md',
  'plans',
  'apps/api/drizzle',
]

export const SCOPES = {
  packages: ['packages/'],
  skills: ['.agents/skills/'],
  scripts: ['scripts/'],
  apps: ['apps/'],
  docs: ['docs/', 'AGENTS.md', 'CLAUDE.md', 'GEMINI.md', 'DESIGN.md'],
  workflows: ['.github/workflows/'],
  config: [
    'package.json',
    'pnpm-workspace.yaml',
    'turbo.json',
    'tsconfig.base.json',
    'vercel.json',
    'wrangler.jsonc',
    '.gitignore',
    '.vscode/',
  ],
}

const HELP = `Usage: pnpm carta:update [options]

Update this project from upstream Carta using a 3-way merge of exported trees.

Options:
  --check              Preview commits and files that would change without editing
  --only <scopes>      Limit merge to comma-separated scopes:
                       ${Object.keys(SCOPES).join(', ')}
  --to <ref>           Target branch, tag, or 40-char commit SHA (default: main)
  --from <sha>         Override base commit SHA when .carta.json is missing
  --continue           Finish an in-progress update after resolving conflicts or checks
  --abort              Abort an in-progress update and restore the starting commit
  --skip-checks        Skip pnpm type-check and pnpm test during finalization
  --help, -h           Show this help message
`

export function parseArgs(args) {
  const options = {
    check: false,
    continueUpdate: false,
    abort: false,
    skipChecks: false,
    only: null,
    to: null,
    from: null,
    help: false,
  }

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i]
    if (arg === '--') continue
    if (arg === '--help' || arg === '-h') {
      options.help = true
      return options
    }
    if (arg === '--check' || arg === '--dry-run') {
      options.check = true
      continue
    }
    if (arg === '--continue') {
      options.continueUpdate = true
      continue
    }
    if (arg === '--abort') {
      options.abort = true
      continue
    }
    if (arg === '--skip-checks') {
      options.skipChecks = true
      continue
    }
    if (arg === '--only' || arg.startsWith('--only=')) {
      const raw = arg === '--only' ? args[++i] : arg.slice('--only='.length)
      if (!raw) throw new Error('--only requires at least one scope.')
      const scopes = raw.split(',').map((s) => s.trim()).filter(Boolean)
      for (const scope of scopes) {
        if (!SCOPES[scope]) throw new Error(`Unknown scope "${scope}". Valid scopes: ${Object.keys(SCOPES).join(', ')}.`)
      }
      options.only = [...new Set(scopes)]
      continue
    }
    if (arg === '--to' || arg.startsWith('--to=')) {
      const value = arg === '--to' ? args[++i] : arg.slice('--to='.length)
      if (!value) throw new Error('--to requires a branch, tag, or commit SHA.')
      options.to = value
      continue
    }
    if (arg === '--from' || arg.startsWith('--from=')) {
      const value = arg === '--from' ? args[++i] : arg.slice('--from='.length)
      if (!value) throw new Error('--from requires a 40-char commit SHA.')
      options.from = value
      continue
    }
    throw new Error(`Unknown option: ${arg}`)
  }

  if (options.continueUpdate && options.abort) throw new Error('--continue and --abort cannot be used together.')
  if ((options.continueUpdate || options.abort) && (options.check || options.only || options.to || options.from)) {
    throw new Error('--continue and --abort cannot be combined with --check, --only, --to, or --from.')
  }
  return options
}

function runCommandDefault(command, args, { cwd, env, inherit = false } = {}) {
  if (process.platform === 'win32' && ['npm', 'pnpm'].includes(command)) {
    const output = execFileSync(process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', command, ...args], {
      cwd,
      env,
      encoding: 'utf8',
      stdio: inherit ? 'inherit' : ['ignore', 'pipe', 'pipe'],
    })
    return typeof output === 'string' ? output.trim() : ''
  }

  const output = execFileSync(command, args, {
    cwd,
    env,
    encoding: 'utf8',
    stdio: inherit ? 'inherit' : ['ignore', 'pipe', 'pipe'],
  })
  return typeof output === 'string' ? output.trim() : ''
}

function gitDir(cwd, run) {
  return resolve(cwd, run('git', ['rev-parse', '--git-dir'], { cwd }))
}

function statePath(cwd, run) {
  return join(gitDir(cwd, run), STATE_FILE)
}

function writeJsonAtomic(filePath, data) {
  const tempPath = `${filePath}.${process.pid}.tmp`
  writeFileSync(tempPath, `${JSON.stringify(data, null, 2)}\n`)
  renameSync(tempPath, filePath)
}

function readMetadata(cwd) {
  const path = join(cwd, METADATA_FILE)
  if (!existsSync(path)) return null
  const parsed = JSON.parse(readFileSync(path, 'utf8'))
  if (!parsed || typeof parsed !== 'object' || typeof parsed.commit !== 'string') {
    throw new Error(`Invalid ${METADATA_FILE}: expected a JSON object with a "commit" string.`)
  }
  return {
    repository: typeof parsed.repository === 'string' ? parsed.repository : DEFAULT_REPOSITORY,
    branch: typeof parsed.branch === 'string' ? parsed.branch : DEFAULT_BRANCH,
    commit: parsed.commit,
  }
}

function githubSlug(repository) {
  const match = repository.match(/github\.com[/:]([^/]+)\/([^/.]+?)(?:\.git)?$/)
  return match ? `${match[1]}/${match[2]}` : null
}

function isCommitSha(value) {
  return /^[0-9a-f]{40}$/i.test(value)
}

export function resolveRemoteRef(repository, ref, cwd, run = runCommandDefault) {
  if (isCommitSha(ref)) return ref.toLowerCase()
  const raw = run('git', ['ls-remote', repository, `refs/heads/${ref}`, `refs/tags/${ref}`, `refs/tags/${ref}^{}`], { cwd })
  const refs = new Map()
  for (const line of raw.split('\n')) {
    if (!line) continue
    const [sha, name] = line.split(/\s+/)
    if (sha && name) refs.set(name, sha)
  }
  const resolved = refs.get(`refs/tags/${ref}^{}`) ?? refs.get(`refs/tags/${ref}`) ?? refs.get(`refs/heads/${ref}`)
  if (!resolved) throw new Error(`Could not resolve ref "${ref}" in ${repository}.`)
  return resolved
}

export async function exportCartaRef(repository, sha, destination, cwd, run = runCommandDefault) {
  mkdirSync(destination, { recursive: true })
  const slug = githubSlug(repository)
  if (slug && !existsSync(repository)) {
    const archiveUrl = `https://github.com/${slug}/archive/${sha}.tar.gz`
    const response = await fetch(archiveUrl, { redirect: 'follow' })
    if (!response.ok) throw new Error(`Failed to download Carta archive for ${sha.slice(0, 7)} (${response.status} ${response.statusText}).`)
    const archiveFile = join(dirname(destination), `${sha}.tar.gz`)
    writeFileSync(archiveFile, Buffer.from(await response.arrayBuffer()))
    run('tar', ['-xzf', archiveFile, '--strip-components=1', '-C', destination], { cwd })
    rmSync(archiveFile, { force: true })
    return
  }

  const archiveFile = join(dirname(destination), `${sha}.tar`)
  run('git', ['archive', '--format=tar', '--output', archiveFile, sha], { cwd: repository })
  run('tar', ['-xf', archiveFile, '-C', destination], { cwd })
  rmSync(archiveFile, { force: true })
}

function matchesRule(relPath, rule) {
  return rule.endsWith('/') ? relPath.startsWith(rule) : relPath === rule || relPath.startsWith(`${rule}/`)
}

function matchesScopes(relPath, scopes) {
  return scopes.some((scope) => SCOPES[scope].some((rule) => matchesRule(relPath, rule)))
}

function pruneDirectory(root, current, keepPredicate) {
  let kept = false
  for (const entry of readdirSync(current, { withFileTypes: true })) {
    const full = join(current, entry.name)
    const rel = full.slice(root.length + 1).replaceAll('\\', '/')
    if (entry.isDirectory()) {
      if (APP_OWNED_PATHS.some((rule) => matchesRule(rel, rule))) {
        rmSync(full, { recursive: true, force: true })
        continue
      }
      const childKept = pruneDirectory(root, full, keepPredicate)
      if (!childKept) rmSync(full, { recursive: true, force: true })
      else kept = true
    } else if (APP_OWNED_PATHS.some((rule) => matchesRule(rel, rule)) || (keepPredicate && !keepPredicate(rel))) {
      rmSync(full, { force: true })
    } else {
      kept = true
    }
  }
  return kept
}

function treeFromDirectory(directory, scratch, label, cwd, run) {
  const indexFile = join(scratch, `index-${label}`)
  rmSync(indexFile, { force: true })
  const env = { ...process.env, GIT_INDEX_FILE: indexFile, GIT_WORK_TREE: directory }
  run('git', ['-c', 'core.autocrlf=false', 'add', '-A', '--force', '--', '.'], { cwd, env })
  const tree = run('git', ['write-tree'], { cwd, env })
  rmSync(indexFile, { force: true })
  return tree
}

async function fetchChangelog(repository, from, to, cwd, run) {
  const slug = githubSlug(repository)
  if (slug && !existsSync(repository)) {
    try {
      const response = await fetch(`https://api.github.com/repos/${slug}/compare/${from}...${to}`, {
        headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'carta-update' },
      })
      if (!response.ok) return []
      const payload = await response.json()
      return (payload.commits ?? []).map((entry) => `${entry.sha.slice(0, 7)} ${entry.commit.message.split('\n')[0]}`)
    } catch {
      return []
    }
  }

  try {
    const out = run('git', ['log', '--oneline', `${from}..${to}`], { cwd: repository })
    return out ? out.split('\n') : []
  } catch {
    return []
  }
}

function scopeForPath(relPath) {
  for (const [scope, rules] of Object.entries(SCOPES)) {
    if (rules.some((rule) => matchesRule(relPath, rule))) return scope
  }
  return 'other'
}

function unmergedFiles(cwd, run) {
  const out = run('git', ['diff', '--name-only', '--diff-filter=U'], { cwd })
  return out ? out.split('\n').filter(Boolean) : []
}

function backupBranchName(now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0')
  return `carta-backup/${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}-${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}`
}

function readGitConfig(key, cwd, run) {
  try {
    return run('git', ['config', key], { cwd })
  } catch {
    return ''
  }
}

function commitChanges(message, cwd, run) {
  run('git', ['add', '-A'], { cwd })
  if (!run('git', ['status', '--short'], { cwd })) return false
  const args = []
  if (!readGitConfig('user.name', cwd, run)) args.push('-c', 'user.name=Carta')
  if (!readGitConfig('user.email', cwd, run)) args.push('-c', 'user.email=carta@local')
  args.push('commit', '-m', message)
  run('git', args, { cwd, inherit: true })
  return true
}

function finalizeUpdate(state, { cwd, run, skipChecks }) {
  const conflicts = unmergedFiles(cwd, run)
  if (conflicts.length > 0) {
    throw new Error(
      `Resolve merge conflicts before running --continue:\n${conflicts.map((file) => `  - ${file}`).join('\n')}`,
    )
  }

  if (!state.only) {
    writeJsonAtomic(join(cwd, METADATA_FILE), {
      repository: state.repository,
      branch: state.branch,
      commit: state.to,
    })
  }

  run('pnpm', ['install'], { cwd, inherit: true })

  if (!skipChecks) {
    run('pnpm', ['type-check'], { cwd, inherit: true })
    run('pnpm', ['test'], { cwd, inherit: true })
  }

  const scopeSuffix = state.only ? ` (${state.only.join(', ')})` : ''
  const message = `chore: update Carta to ${state.to.slice(0, 7)}${scopeSuffix}\n\nCarta-From: ${state.from}\nCarta-To: ${state.to}\n`
  commitChanges(message, cwd, run)
  rmSync(statePath(cwd, run), { force: true })

  if (state.only) {
    console.log(`Updated Carta scopes (${state.only.join(', ')}) to ${state.to.slice(0, 7)}. ${METADATA_FILE} remains at ${state.from.slice(0, 7)} until a full update runs.`)
  } else {
    console.log(`Updated Carta from ${state.from.slice(0, 7)} to ${state.to.slice(0, 7)}. Backup branch: ${state.backupBranch}`)
  }
}

function abortUpdate(cwd, run) {
  const file = statePath(cwd, run)
  if (!existsSync(file)) throw new Error('No Carta update is currently in progress.')
  const state = JSON.parse(readFileSync(file, 'utf8'))

  const cherryPickHead = join(gitDir(cwd, run), 'CHERRY_PICK_HEAD')
  if (existsSync(cherryPickHead)) {
    try {
      run('git', ['cherry-pick', '--abort'], { cwd })
    } catch {}
  }

  run('git', ['reset', '--hard', state.startHead], { cwd })
  run('git', ['clean', '-fd'], { cwd })
  rmSync(file, { force: true })
  console.log(`Aborted Carta update and restored ${state.startHead.slice(0, 7)}. Backup branch retained: ${state.backupBranch}`)
}

export async function runUpdate(rawArgs, { cwd, run = runCommandDefault, exportRef = exportCartaRef } = {}) {
  const options = parseArgs(rawArgs)
  if (options.help) {
    console.log(HELP)
    return { status: 'help' }
  }

  const projectRoot = cwd ?? resolveProjectRoot(process.cwd(), run)
  const pendingFile = statePath(projectRoot, run)

  if (options.abort) {
    abortUpdate(projectRoot, run)
    return { status: 'aborted' }
  }

  if (options.continueUpdate) {
    if (!existsSync(pendingFile)) throw new Error('No Carta update is currently in progress.')
    const state = JSON.parse(readFileSync(pendingFile, 'utf8'))
    finalizeUpdate(state, { cwd: projectRoot, run, skipChecks: options.skipChecks || state.skipChecks })
    return { status: 'updated', from: state.from, to: state.to, backupBranch: state.backupBranch }
  }

  if (existsSync(pendingFile)) {
    throw new Error('A Carta update is already in progress. Run "pnpm carta:update --continue" or "pnpm carta:update --abort".')
  }

  const metadata = readMetadata(projectRoot)
  const repository = metadata?.repository ?? DEFAULT_REPOSITORY
  const branch = metadata?.branch ?? DEFAULT_BRANCH
  const from = options.from ?? metadata?.commit
  if (!from) {
    throw new Error(`Missing ${METADATA_FILE}. Pass --from <40-char-carta-commit> once to record the starting Carta commit.`)
  }
  if (!isCommitSha(from)) throw new Error(`Invalid base commit SHA: ${from}`)

  const targetRef = options.to ?? branch
  const to = resolveRemoteRef(repository, targetRef, projectRoot, run)

  if (from === to) {
    console.log(`Carta is already up to date at ${to.slice(0, 7)}.`)
    return { status: 'up-to-date', from, to }
  }

  if (!options.check && run('git', ['status', '--short'], { cwd: projectRoot })) {
    throw new Error('Working tree must be clean before running pnpm carta:update. Commit or stash your changes first.')
  }

  const scratch = mkdtempSync(join(tmpdir(), 'carta-update-'))
  try {
    const baseDir = join(scratch, 'base')
    const targetDir = join(scratch, 'target')
    await exportRef(repository, from, baseDir, projectRoot, run)
    await exportRef(repository, to, targetDir, projectRoot, run)

    const keepPredicate = options.only ? (relPath) => matchesScopes(relPath, options.only) : null
    pruneDirectory(baseDir, baseDir, keepPredicate)
    pruneDirectory(targetDir, targetDir, keepPredicate)

    const baseTree = treeFromDirectory(baseDir, scratch, 'base', projectRoot, run)
    const targetTree = treeFromDirectory(targetDir, scratch, 'target', projectRoot, run)
    const diffLines = run('git', ['diff', '--name-status', baseTree, targetTree], { cwd: projectRoot })
      .split('\n')
      .filter(Boolean)

    if (options.check) {
      const commits = await fetchChangelog(repository, from, to, projectRoot, run)
      console.log(`Carta update available: ${from.slice(0, 7)} -> ${to.slice(0, 7)} (${targetRef})`)
      if (commits.length > 0) {
        console.log('\nCommits:')
        for (const line of commits) console.log(`  ${line}`)
      }
      if (diffLines.length === 0) {
        console.log('\nNo template files changed in the selected scope.')
      } else {
        const grouped = new Map()
        for (const line of diffLines) {
          const [status, ...rest] = line.split('\t')
          const file = rest[rest.length - 1]
          const bucket = scopeForPath(file)
          if (!grouped.has(bucket)) grouped.set(bucket, [])
          grouped.get(bucket).push(`${status}  ${rest.join(' -> ')}`)
        }
        console.log('\nFiles:')
        for (const [scope, items] of grouped) {
          console.log(`  [${scope}]`)
          for (const item of items) console.log(`    ${item}`)
        }
      }
      return { status: 'checked', from, to, commits, files: diffLines }
    }

    const startHead = run('git', ['rev-parse', 'HEAD'], { cwd: projectRoot })
    let backupBranch = backupBranchName()
    let suffix = 1
    while (run('git', ['branch', '--list', backupBranch], { cwd: projectRoot })) {
      backupBranch = `${backupBranchName()}-${suffix++}`
    }
    run('git', ['branch', backupBranch, startHead], { cwd: projectRoot })

    const state = {
      from,
      to,
      ref: targetRef,
      repository,
      branch,
      backupBranch,
      startHead,
      only: options.only,
      skipChecks: options.skipChecks,
    }
    writeJsonAtomic(pendingFile, state)

    if (baseTree !== targetTree) {
      const baseCommit = run('git', ['commit-tree', baseTree, '-m', `Carta base ${from.slice(0, 7)}`], { cwd: projectRoot })
      const targetCommit = run('git', ['commit-tree', targetTree, '-p', baseCommit, '-m', `Carta target ${to.slice(0, 7)}`], { cwd: projectRoot })

      try {
        run('git', ['cherry-pick', '--no-commit', targetCommit], { cwd: projectRoot, inherit: true })
      } catch {
        const conflicts = unmergedFiles(projectRoot, run)
        if (conflicts.length > 0) {
          console.error(`\nCarta update from ${from.slice(0, 7)} to ${to.slice(0, 7)} paused with merge conflicts:`)
          for (const file of conflicts) console.error(`  - ${file}`)
          console.error(`\nBackup branch created: ${backupBranch}`)
          console.error('Resolve the conflicts above, then run:\n  pnpm carta:update --continue')
          console.error('Or abort and restore your starting commit:\n  pnpm carta:update --abort')
          return { status: 'conflicts', from, to, conflicts, backupBranch }
        }
        abortUpdate(projectRoot, run)
        throw new Error('Failed to apply Carta update.')
      }
    }

    finalizeUpdate(state, { cwd: projectRoot, run, skipChecks: options.skipChecks })
    return { status: 'updated', from, to, backupBranch }
  } finally {
    rmSync(scratch, { recursive: true, force: true })
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const result = await runUpdate(process.argv.slice(2))
    if (result.status === 'conflicts') process.exitCode = 1
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 1
  }
}
