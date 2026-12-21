import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { parseDatabaseTarget } from '../apps/api/src/db-target.ts'

export function resolveBuildMigrationUrl(env) {
  return env.DATABASE_URL_UNPOOLED || env.POSTGRES_URL_NON_POOLING || env.DATABASE_URL || ''
}

export function shouldRunBuildMigrations(env) {
  if (env.CARTA_SKIP_BUILD_MIGRATE === '1') return { ran: false, reason: 'skipped' }
  const explicit = env.CARTA_BUILD_MIGRATE === '1'
  const hosted = env.VERCEL === '1' || env.WORKERS_CI === '1' || env.CF_PAGES === '1'
  if (!explicit && !hosted) return { ran: false, reason: 'local' }
  const url = resolveBuildMigrationUrl(env)
  if (!url) {
    if (explicit) throw new Error('CARTA_BUILD_MIGRATE=1 requires DATABASE_URL to be a PostgreSQL URL.')
    return { ran: false, reason: 'no-database-url' }
  }
  if (parseDatabaseTarget(url).kind !== 'postgres') {
    throw new Error('Build migrations require a PostgreSQL DATABASE_URL. Embedded PGlite is unsupported.')
  }
  return { ran: true, reason: explicit ? 'explicit' : 'hosted', connectionString: url }
}

export function maybeRunBuildMigrations({
  env,
  workspaceRoot,
  runMigrate = (connectionString) => {
    const cwd = join(workspaceRoot, 'apps', 'api')
    execFileSync(process.execPath, [join(cwd, 'scripts', 'migrate.mjs')], {
      cwd,
      stdio: 'inherit',
      env: { ...env, DATABASE_URL: connectionString },
    })
  },
}) {
  const result = shouldRunBuildMigrations(env)
  if (result.ran) runMigrate(result.connectionString)
  return result
}
