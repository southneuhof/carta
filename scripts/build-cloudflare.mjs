import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { maybeRunBuildMigrations } from './build-migrate.mjs'

const defaultWorkspaceRoot = fileURLToPath(new URL('../', import.meta.url))

export function buildCloudflare({
  workspaceRoot = defaultWorkspaceRoot,
  skipBuild = false,
  env = process.env,
  runMigrate,
} = {}) {
  if (!skipBuild) {
    execFileSync('pnpm', ['--filter', '@southneuhof/api', 'build'], {
      cwd: workspaceRoot,
      stdio: 'inherit',
      env,
    })
    execFileSync('pnpm', ['--filter', '@southneuhof/framework-web', 'build'], {
      cwd: workspaceRoot,
      stdio: 'inherit',
      env: { ...env, VITE_API_URL: '/_api', VITE_PRECOMPRESS: '0' },
    })
    return maybeRunBuildMigrations({ workspaceRoot, env, runMigrate })
  }
  return { ran: false, reason: 'skipped' }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  buildCloudflare()
}
