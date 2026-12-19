import { defaultBranch, ensureClean, ensureRemote, packages, runGit } from './package-repos.mjs'

function pushPackages() {
  ensureClean()
  for (const pkg of packages) {
    ensureRemote(pkg)
    const branch = pkg.branch ?? defaultBranch
    console.log(`split ${pkg.dir}`)
    const splitSha = runGit(['subtree', 'split', `--prefix=${pkg.dir}`])
    console.log(`push ${pkg.dir} to ${pkg.remoteName}#${branch}`)
    runGit(['push', pkg.remoteName, `${splitSha}:refs/heads/${branch}`], { inherit: true })
  }
}

const actions = {
  push: pushPackages,
  'push-all'() {
    pushPackages()
    const branch = runGit(['branch', '--show-current'])
    if (!branch) throw new Error('Cannot push the mirror repo from a detached HEAD.')
    console.log(`push repo branch ${branch}`)
    runGit(['push', 'origin', branch], { inherit: true })
  },
}

const command = process.argv[2]
if (!command || !actions[command]) throw new Error(`Usage: node scripts/carta-push-packages.mjs <${Object.keys(actions).join('|')}>`)
actions[command]()
