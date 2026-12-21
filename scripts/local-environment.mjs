#!/usr/bin/env node
import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs, parseEnv } from 'node:util'
import { acquirePgliteLock, assertDatabaseAllowed, parseDatabaseTarget } from '../apps/api/src/db-target.ts'
import { assertTestTarget, checkE2eTarget } from '../apps/api/scripts/test-target.mjs'
import { assertStorageAllowed, headBucket, parseStorageTarget } from '../apps/api/src/storage/index.ts'
import { checkAppUrls, requiredPort } from './app-ports.mts'

const PROBE_TIMEOUT_MS = 2000
const COMMAND_TIMEOUT_MS = 3000
const AUTH_COMMANDS = {
  gh: ['auth', 'status'],
  vercel: ['whoami'],
  wrangler: ['whoami'],
  neon: ['me'],
}
const VALID_NEEDS = ['api', 'web', 'test', 'browser', 'storage']
const SECRETS = new Set(['BETTER_AUTH_SECRET', 'S3_ACCESS_KEY', 'S3_SECRET_KEY', 'CARTA_ADMIN_PASSWORD', 'DATABASE_URL'])
const PLACEHOLDER = 'replace-with-at-least-32-random-characters'
const SETUP_FILES = ['apps/api/.env', 'apps/web/.env', 'apps/api/.env.test', 'apps/api/.env.e2e']
const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const idOf = (t) => (!t ? 'unknown target' : t.kind === 'pglite' ? `pglite:${t.directory}` : `${t.hostname}:${t.port}/${t.database}`)
const fail = (purpose, check, correction) => ({ status: 'FAIL', purpose, check, correction })
const pass = (purpose, check) => ({ status: 'PASS', purpose, check, correction: '-' })
const helpText = `Usage: node scripts/local-environment.mjs <setup|preflight|probe> [--needs ${VALID_NEEDS.join(',')}]\nsetup copies missing local .env files from templates without overwriting.\npreflight checks local configuration and services (default: api,web).\nprobe reports environment capabilities as JSON.`

function runProbeCommand(command, args, { cwd, env }) {
  return new Promise((done) => {
    const child = spawn(command, args, {
      cwd,
      env,
      stdio: ['ignore', 'pipe', 'pipe'],
      signal: AbortSignal.timeout(COMMAND_TIMEOUT_MS),
      killSignal: 'SIGKILL',
    })
    let stdout = ''
    let stderr = ''
    child.stdout.setEncoding('utf8').on('data', (chunk) => { stdout += chunk })
    child.stderr.setEncoding('utf8').on('data', (chunk) => { stderr += chunk })
    child.once('error', ({ code }) => {
      child.stdout.destroy()
      child.stderr.destroy()
      done({ installed: code !== 'ENOENT', status: null, stdout, stderr })
    })
    child.once('close', (status) => done({ installed: true, status, stdout, stderr }))
  })
}

async function findChromiumExecutable(root, probe) {
  try {
    const executablePath = probe
      ? await probe()
      : createRequire(resolve(root, 'apps/web/package.json'))('@playwright/test').chromium.executablePath()
    return executablePath && existsSync(executablePath) ? executablePath : null
  } catch {
    return null
  }
}

export async function probeEnvironment({ root = rootDir, env = process.env, probes = {} } = {}) {
  const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'))
  const required = pkg.engines?.node ?? null
  const minimum = required?.match(/^>=\s*(\d+)$/)
  const version = process.versions.node
  const run = probes.runCommand ?? runProbeCommand
  const command = (name, args) => run(name, args, { cwd: root, env: { ...env, CI: '1' } })
  const exists = (path) => existsSync(resolve(root, path))
  const localWrangler = resolve(root, 'node_modules/.bin/wrangler')

  const cliChecks = Object.entries(AUTH_COMMANDS).map(async ([name, args]) => {
    let result = await command(name, args)
    if (name === 'wrangler' && !result.installed && existsSync(localWrangler)) {
      result = await command(localWrangler, args)
    }
    const authenticated = result.status === 0
      && (name !== 'wrangler' || !/not authenticated/i.test(`${result.stdout}\n${result.stderr}`))
    return [name, { installed: result.installed, authenticated }]
  })
  const [pnpm, git, workTree, origin, executablePath, clis] = await Promise.all([
    command('pnpm', ['--version']),
    command('git', ['--version']),
    command('git', ['rev-parse', '--is-inside-work-tree']),
    command('git', ['remote']),
    findChromiumExecutable(root, probes.chromiumExecutable),
    Promise.all(cliChecks),
  ])
  const pnpmVersion = pnpm.stdout.trim()

  return {
    node: { version, required, satisfies: required === null || (minimum !== null && Number(version.split('.')[0]) >= Number(minimum[1])) },
    pnpm: {
      available: pnpm.installed,
      version: pnpm.status === 0 && /^\d+\.\d+\.\d+(?:-[\w.-]+)?$/.test(pnpmVersion) ? pnpmVersion : null,
      required: pkg.packageManager ?? null,
    },
    git: {
      available: git.installed,
      insideWorkTree: workTree.status === 0 && workTree.stdout.trim() === 'true',
      hasOriginRemote: origin.status === 0 && origin.stdout.split(/\r?\n/).includes('origin'),
    },
    dependenciesInstalled: exists('apps/api/node_modules') && exists('apps/web/node_modules'),
    playwrightChromium: { available: executablePath !== null, executablePath },
    localEnv: {
      apiEnv: exists('apps/api/.env'),
      webEnv: exists('apps/web/.env'),
      testEnv: exists('apps/api/.env.test'),
      e2eEnv: exists('apps/api/.env.e2e'),
    },
    clis: Object.fromEntries(clis),
  }
}

export function redactSecrets(text) {
  return String(text).split('\n').map((line) => {
    const [name, ...rest] = line.split('=')
    return rest.length && SECRETS.has(name.trim()) ? `${name.trim()}=<redacted>` : line
  }).join('\n')
}

export function parseNeeds(argv) {
  const { values } = parseArgs({ args: argv, options: { needs: { type: 'string', multiple: true }, help: { type: 'boolean', short: 'h' } } })
  if (values.help) return { help: true }
  if (!values.needs?.length) return { needs: ['api', 'web'] }
  const needs = values.needs.flatMap((raw) => raw.split(',').map((p) => p.trim()))
  if (!needs.length || needs.some((v) => !v)) throw new Error(`--needs requires a comma-separated list: ${VALID_NEEDS.join(',')}.`)
  const unknown = needs.filter((v) => !VALID_NEEDS.includes(v))
  if (unknown.length) throw new Error(`Unknown --needs value: ${unknown.join(', ')}. Use only: ${VALID_NEEDS.join(',')}.`)
  if (new Set(needs).size !== needs.length) throw new Error('Duplicate --needs value.')
  return { needs }
}

function readEnvFile(path, label) {
  if (!existsSync(path)) throw new Error(`${label} is missing at ${path}. Run pnpm setup:local, then edit the file.`)
  const cfg = parseEnv(readFileSync(path, 'utf8'))
  for (const [k, v] of Object.entries(cfg)) if (v.includes(PLACEHOLDER)) throw new Error(`${label} still has the template placeholder in ${k}. Replace it before running checks.`)
  return cfg
}

function reqField(cfg, name, label) {
  const val = cfg[name]?.trim()
  if (!val) throw new Error(`${label} must declare ${name}.`)
  return val
}

function checkTestTarget({ apiRoot, env, root }) {
  const path = resolve(apiRoot, '.env.test')
  const configuration = existsSync(path) ? parseEnv(readFileSync(path, 'utf8')) : {}
  const effective = { ...configuration }
  for (const [k, v] of Object.entries(env)) if (v !== undefined) effective[k] = v
  return { target: assertTestTarget({ cwd: apiRoot, env: effective, baseDir: root }), configuration }
}

function checkApplication(need, apiRoot, webRoot, root) {
  const apiPath = resolve(apiRoot, '.env'), webPath = resolve(webRoot, '.env'), isApi = need === 'api'
  if (isApi && !existsSync(resolve(apiRoot, 'node_modules'))) return [fail(need, 'dependencies', 'pnpm install')]
  let cfg
  try { cfg = isApi ? readEnvFile(apiPath, 'apps/api/.env') : readEnvFile(webPath, 'apps/web/.env') }
  catch (e) { return [fail(need, `${need} configuration`, 'pnpm setup:local'), fail(need, `${need} configuration detail`, redactSecrets(e.message))] }
  if (isApi && ['API_PORT', 'DATABASE_URL', 'BETTER_AUTH_URL', 'APP_ORIGIN'].some((k) => !cfg[k]?.trim())) return [fail(need, 'required API values', 'edit apps/api/.env')]
  let dbTarget
  let storageTarget
  if (isApi) {
    try {
      dbTarget = parseDatabaseTarget(cfg.DATABASE_URL, root)
      assertDatabaseAllowed(dbTarget)
    } catch (e) {
      return [fail(need, 'API database target', redactSecrets(e.message))]
    }
    if (cfg.S3_ENDPOINT?.trim() && cfg.S3_BUCKET?.trim() && cfg.S3_ENDPOINT.trim().startsWith('local://')) {
      try {
        storageTarget = parseStorageTarget({ endpoint: cfg.S3_ENDPOINT, bucket: cfg.S3_BUCKET }, root)
        assertStorageAllowed(storageTarget)
      } catch (e) {
        return [fail(need, 'API storage target', redactSecrets(e.message))]
      }
    }
  }
  try {
    const a = isApi ? cfg : readEnvFile(apiPath, 'apps/api/.env'), w = isApi ? readEnvFile(webPath, 'apps/web/.env') : cfg
    checkAppUrls({
      apiPort: requiredPort(reqField(a, 'API_PORT', 'apps/api/.env'), 'API_PORT', 'apps/api/.env'),
      webPort: requiredPort(reqField(w, 'WEB_PORT', 'apps/web/.env'), 'WEB_PORT', 'apps/web/.env'),
      betterAuthUrl: reqField(a, 'BETTER_AUTH_URL', 'apps/api/.env'), appOrigin: reqField(a, 'APP_ORIGIN', 'apps/api/.env'), viteApiUrl: reqField(w, 'VITE_API_URL', 'apps/web/.env'),
    }, apiPath, webPath)
    const results = [pass(need, isApi ? 'dependencies and configuration' : 'web configuration')]
    if (dbTarget?.kind === 'pglite') results.push(pass(need, `embedded PGlite target ${dbTarget.directory}`))
    if (storageTarget?.kind === 'local') results.push(pass(need, `local storage target ${storageTarget.bucketDirectory}`))
    return results
  } catch (e) { return [fail(need, 'port and URL rules', redactSecrets(e.message))] }
}

async function queryCurrentDb({ connectionString }) {
  const { Pool } = createRequire(resolve(rootDir, 'apps/api/package.json'))('pg')
  const pool = new Pool({ connectionString, connectionTimeoutMillis: PROBE_TIMEOUT_MS })
  try { return (await pool.query('select current_database()')).rows[0]?.current_database } finally { await pool.end() }
}

async function queryPgliteDb({ directory, database }) {
  const releaseLock = acquirePgliteLock(directory)
  let client
  try {
    mkdirSync(dirname(directory), { recursive: true })
    const { PGlite } = createRequire(resolve(rootDir, 'apps/api/package.json'))('@electric-sql/pglite')
    client = new PGlite(directory)
    await client.query('select 1')
    return database
  } finally {
    try {
      await client?.close()
    } finally {
      releaseLock()
    }
  }
}

async function checkDatabase(need, { target, configuration }, probes, root) {
  const isBrowser = need === 'browser', purpose = isBrowser ? 'e2e' : 'test', results = [pass(need, `${purpose} target ${idOf(target)}`)]
  if (isBrowser) {
    if (!await findChromiumExecutable(root, probes.chromiumExecutable)) {
      return [...results, fail(need, 'chromium executable', 'pnpm exec playwright install chromium')]
    }
    results.push(pass(need, 'chromium executable present'))
  }
  const isPglite = target.kind === 'pglite'
  const probe = (isBrowser ? probes.queryE2eDatabase : probes.queryDatabase) ?? (isPglite ? queryPgliteDb : queryCurrentDb)
  try {
    const connected = await probe({ connectionString: configuration.DATABASE_URL, ...target })
    const check = isPglite
      ? `connected embedded PGlite ${isBrowser ? 'e2e ' : ''}database ${connected}`
      : `connected ${isBrowser ? 'e2e ' : ''}database ${connected}`
    results.push(connected === target.database ? pass(need, check) : fail(need, check, `point apps/api/.env.${purpose} at ${target.database}`))
  } catch (error) {
    const correction = isPglite
      ? redactSecrets(error instanceof Error ? error.message : `check embedded PGlite directory ${target.directory}`)
      : `create the ${target.database} database; pnpm --filter @southneuhof/api ${isBrowser ? 'e2e:migrate' : 'db:migrate:test'}`
    results.push(fail(need, `${purpose} database ${idOf(target)}`, correction))
  }
  return results
}

async function checkStorage({ bucket, configuration }, probes, root) {
  const { S3_ENDPOINT, S3_ACCESS_KEY, S3_SECRET_KEY } = configuration
  let storageTarget
  try {
    storageTarget = parseStorageTarget(
      { endpoint: S3_ENDPOINT, bucket, accessKey: S3_ACCESS_KEY, secretKey: S3_SECRET_KEY },
      root,
    )
    assertStorageAllowed(storageTarget)
  } catch (e) {
    return [fail('storage', 'e2e storage target', redactSecrets(e.message))]
  }

  const results = [pass('storage', `e2e storage target ${bucket}`)]
  try {
    if (storageTarget.kind === 's3' && probes.headBucket) {
      await probes.headBucket({ bucket, endpoint: S3_ENDPOINT })
    } else {
      await headBucket(AbortSignal.timeout(PROBE_TIMEOUT_MS), storageTarget)
    }
    const label = storageTarget.kind === 'local'
      ? `local storage directory ${storageTarget.bucketDirectory}`
      : `e2e bucket ${bucket}`
    results.push(pass('storage', label))
  } catch (e) {
    const label = storageTarget.kind === 'local'
      ? `local storage directory ${storageTarget.bucketDirectory}`
      : `e2e bucket ${bucket}`
    const correction = storageTarget.kind === 'local'
      ? redactSecrets(e instanceof Error ? e.message : String(e))
      : `create the ${bucket} bucket in the S3 service`
    results.push(fail('storage', label, correction))
  }
  return results
}

export async function preflight(needs, { root = rootDir, env = process.env, probes = {} } = {}) {
  const results = [], apiRoot = resolve(root, 'apps/api')
  let e2e
  for (const need of needs) {
    if (need === 'api' || need === 'web') { results.push(...checkApplication(need, apiRoot, resolve(root, 'apps/web'), root)); continue }
    let checked
    try { checked = need === 'test' ? checkTestTarget({ apiRoot, env, root }) : (e2e ??= checkE2eTarget({ apiRoot, env, baseDir: root })) } catch (e) {
      const check = need === 'storage' ? 'e2e storage target' : need === 'test' ? 'test target' : 'e2e target'
      results.push(fail(need, check, redactSecrets(e.message)))
      continue
    }
    results.push(...(need === 'storage' ? await checkStorage(checked, probes, root) : await checkDatabase(need, checked, probes, root)))
  }
  return { needs, results }
}

export const formatResults = ({ needs, results }) => ({
  text: redactSecrets([`SCOPE ${needs.join(',')}`, ...results.map((r) => `${r.status} ${r.purpose} ${r.check} :: ${r.correction}`)].join('\n')),
  failed: results.filter((r) => r.status === 'FAIL').length,
})

export function setupLocal({ root = rootDir, createSecret = () => randomBytes(32).toString('hex') } = {}) {
  if (!['package.json', 'apps/api', 'apps/web'].every((p) => existsSync(resolve(root, p)))) throw new Error('Run pnpm setup:local from the repository root.')
  const created = [], kept = []
  for (const dest of SETUP_FILES) {
    const tplPath = resolve(root, `${dest}.example`), destPath = resolve(root, dest)
    if (!existsSync(tplPath)) throw new Error(`Template is missing: ${dest}.example.`)
    const tpl = readFileSync(tplPath, 'utf8')
    parseEnv(tpl)
    if (existsSync(destPath)) { readEnvFile(destPath, dest); kept.push(dest); continue }
    mkdirSync(dirname(destPath), { recursive: true })
    writeFileSync(destPath, dest === 'apps/api/.env' ? tpl.replaceAll(PLACEHOLDER, createSecret()) : tpl, { flag: 'wx' })
    created.push(dest)
  }
  return { created, kept }
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const [op, ...opts] = process.argv.slice(2).filter((arg) => arg !== '--')
  try {
    if (!op || op === '--help' || op === '-h') console.log(helpText)
    else if (op === 'probe') console.log(JSON.stringify(await probeEnvironment(), null, 2))
    else if (op !== 'setup' && op !== 'preflight') throw new Error(`Unknown operation: ${op}. Use setup, preflight, probe, or --help.`)
    else {
      if (op === 'setup') {
        if (opts.length) throw new Error('setup takes no options. Use preflight --needs ... for checks.')
        const { created, kept } = setupLocal()
        for (const f of created) console.log(`CREATED setup ${f}`)
        for (const f of kept) console.log(`KEPT setup ${f} :: edit it directly, setup never overwrites`)
        let usesPglite = false
        let usesLocalStorage = false
        try {
          const apiEnv = parseEnv(readFileSync(resolve(rootDir, 'apps/api/.env'), 'utf8'))
          try {
            usesPglite = Boolean(apiEnv.DATABASE_URL && parseDatabaseTarget(apiEnv.DATABASE_URL, rootDir).kind === 'pglite')
          } catch {}
          try {
            usesLocalStorage = Boolean(
              apiEnv.S3_ENDPOINT && apiEnv.S3_BUCKET && parseStorageTarget({ endpoint: apiEnv.S3_ENDPOINT, bucket: apiEnv.S3_BUCKET }, rootDir).kind === 'local',
            )
          } catch {}
        } catch {}
        const setupSummary = usesPglite && usesLocalStorage
          ? 'setup configured local .env files with embedded PGlite and local file storage, and Chromium is not checked until you run pnpm module:preflight -- --needs api,web,test,browser,storage.'
          : usesPglite
            ? 'setup configured local .env files with embedded PGlite, and Chromium and S3 are not checked until you run pnpm module:preflight -- --needs api,web,test,browser,storage.'
            : usesLocalStorage
              ? 'setup configured local .env files with local file storage, and PostgreSQL and Chromium are not checked until you run pnpm module:preflight -- --needs api,web,test,browser,storage.'
              : 'setup does not check PostgreSQL, Chromium, or S3 until you run pnpm module:preflight -- --needs api,web,test,browser,storage.'
        console.log(setupSummary)
      }
      const { needs, help } = parseNeeds(opts)
      if (help) console.log(helpText)
      else {
        const { text, failed } = formatResults(await preflight(needs))
        console.log(text)
        if (failed) { if (op === 'setup') console.log('Next: fix each FAIL correction above, then rerun pnpm setup:local.'); process.exitCode = 1 }
      }
    }
  } catch (e) { console.error(`FAIL ${op === 'setup' ? 'setup' : 'local-environment'} ${redactSecrets(e.message)} :: rerun with --help`); process.exitCode = 1 }
}
