#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { dirname, isAbsolute, resolve } from 'node:path'
import { createRequire } from 'node:module'
import { parseEnv } from 'node:util'
import { fileURLToPath } from 'node:url'
import { assertTestTarget, checkE2eTarget, databaseIdentity } from '../apps/api/scripts/test-target.mjs'
import { headBucket } from '../apps/api/src/storage/s3.ts'

export { databaseIdentity }
export const PROBE_TIMEOUT_MS = 2000
export const VALID_NEEDS = ['api', 'web', 'test', 'browser', 'storage']
const SECRET_NAMES = new Set(['BETTER_AUTH_SECRET', 'S3_ACCESS_KEY', 'S3_SECRET_KEY', 'CARTA_ADMIN_PASSWORD', 'DATABASE_URL'])
const API_SECRET_PLACEHOLDER = 'replace-with-at-least-32-random-characters'

export const scriptRoot = () => resolve(dirname(fileURLToPath(import.meta.url)), '..')
export const setupPairs = () => [
  ['apps/api/.env.example', 'apps/api/.env'], ['apps/web/.env.example', 'apps/web/.env'],
  ['apps/api/.env.test.example', 'apps/api/.env.test'], ['apps/api/.env.e2e.example', 'apps/api/.env.e2e'],
]
export const identityLine = (id) => id ? `${id.hostname}:${id.port}/${id.database}` : 'unknown target'
export const stripInlineSecrets = (line) => { const [n, ...r] = line.split('='); return r.length && SECRET_NAMES.has(n.trim()) ? `${n.trim()}=<redacted>` : line }
export const redactSecrets = (text) => String(text).split('\n').map(stripInlineSecrets).join('\n')
const fail = (purpose, check, correction) => ({ status: 'FAIL', purpose, check, correction })
const pass = (purpose, check) => ({ status: 'PASS', purpose, check, correction: '-' })
const requiredField = (cfg, name, label) => { const v = cfg[name]?.trim(); if (!v) throw new Error(`${label} must declare ${name}.`); return v }

export function parseNeeds(argv) {
  const values = []
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === '--needs' || arg.startsWith('--needs=')) {
      const raw = arg === '--needs' ? (argv[++i] ?? '') : arg.slice('--needs='.length)
      if (!raw.trim()) throw new Error('--needs requires a comma-separated list: api,web,test,browser,storage.')
      values.push(...raw.split(',').map((p) => p.trim()))
    } else if (arg === '--help' || arg === '-h') return { help: true }
    else throw new Error(`Unknown argument: ${arg}. Use --needs api,web,test,browser,storage or --help.`)
  }
  if (!values.length) return { needs: ['api', 'web'] }
  const unknown = values.filter((v) => !VALID_NEEDS.includes(v))
  if (unknown.length) throw new Error(`Unknown --needs value: ${unknown.join(', ')}. Use only: ${VALID_NEEDS.join(',')}.`)
  const duplicates = values.filter((v, i) => values.indexOf(v) !== i)
  if (duplicates.length) throw new Error(`Duplicate --needs value: ${[...new Set(duplicates)].join(', ')}.`)
  return { needs: values }
}

export function checkPortAndUrls(apiEnvPath, apiConfig, webEnvPath, webConfig) {
  const apiPort = requiredField(apiConfig, 'API_PORT', 'apps/api/.env')
  const webPort = requiredField(webConfig, 'WEB_PORT', 'apps/web/.env')
  for (const [name, value, owner] of [['API_PORT', apiPort, 'apps/api/.env'], ['WEB_PORT', webPort, 'apps/web/.env']]) {
    const port = Number(value)
    if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error(`${name} is invalid in ${owner}. Set ${name} to a port 1-65535.`)
  }
  const urlPort = (value, name, owner) => {
    try { const p = new URL(value).port; if (!p) throw new Error(); return p }
    catch { throw new Error(`${name} is invalid in ${owner}. Set ${name} to a URL with an explicit port.`) }
  }
  const [betterAuthUrl, appOrigin, viteApiUrl] = [
    requiredField(apiConfig, 'BETTER_AUTH_URL', 'apps/api/.env'),
    requiredField(apiConfig, 'APP_ORIGIN', 'apps/api/.env'),
    requiredField(webConfig, 'VITE_API_URL', 'apps/web/.env'),
  ]
  if (urlPort(betterAuthUrl, 'BETTER_AUTH_URL', apiEnvPath) !== String(apiPort)) throw new Error(`BETTER_AUTH_URL port must equal API_PORT in ${apiEnvPath}.`)
  if (urlPort(viteApiUrl, 'VITE_API_URL', webEnvPath) !== String(apiPort)) throw new Error(`VITE_API_URL port must equal API_PORT in ${apiEnvPath}.`)
  if (urlPort(appOrigin, 'APP_ORIGIN', apiEnvPath) !== String(webPort)) throw new Error(`APP_ORIGIN port must equal WEB_PORT in ${webEnvPath}.`)
  return { apiPort: String(apiPort), webPort: String(webPort), betterAuthUrl, appOrigin, viteApiUrl }
}

export function readEnvFile(path, label) {
  if (!existsSync(path)) throw new Error(`${label} is missing at ${path}. Run pnpm setup:local, then edit the file.`)
  const config = parseEnv(readFileSync(path, 'utf8'))
  for (const [name, value] of Object.entries(config)) {
    if (value.includes(API_SECRET_PLACEHOLDER)) throw new Error(`${label} still has the template placeholder in ${name}. Replace it before running checks.`)
  }
  return config
}

export const checkTestTarget = ({ apiRoot, env = process.env }) => ({
  target: assertTestTarget({ cwd: apiRoot, env, requireEnv: false }),
  configuration: parseEnv(readFileSync(resolve(apiRoot, '.env.test'), 'utf8')),
})

async function realDatabaseName({ connectionString }) {
  let Pool
  try { ;({ Pool } = await import('pg')) } catch { try { ;({ Pool } = createRequire(resolve(scriptRoot(), 'apps/api/package.json'))('pg')) } catch {} }
  if (!Pool) throw new Error('The pg dependency is missing. Run pnpm install.')
  const pool = new Pool({ connectionString, connectionTimeoutMillis: PROBE_TIMEOUT_MS })
  try {
    const client = await pool.connect()
    try { return (await client.query('select current_database()')).rows[0]?.current_database } finally { client.release() }
  } finally { await pool.end() }
}

function resolveChromiumExecutable() {
  for (const anchor of [resolve(scriptRoot(), 'apps/web/package.json'), resolve(scriptRoot(), 'package.json')]) {
    try {
      const req = createRequire(anchor)
      for (const pkg of ['@playwright/test', 'playwright-core']) {
        try { const exe = req(pkg)?.chromium?.executablePath?.(); if (exe) { statSync(exe); return exe } } catch {}
      }
    } catch {}
  }
  throw new Error('Playwright is not installed.')
}

export async function preflight(needs, { root = scriptRoot(), env = process.env, probes = {} } = {}) {
  const results = []
  const [apiRoot, webRoot] = [resolve(root, 'apps/api'), resolve(root, 'apps/web')]
  let e2eCache = null
  const getE2e = () => (e2eCache ??= checkE2eTarget({ apiRoot, env }))
  const probeDb = async (purpose, label, target, connectionString, probe, envFile, migrateCmd) => {
    try {
      const connected = await (probe ? probe({ connectionString, ...target }) : realDatabaseName({ connectionString }))
      results.push(connected === target.database ? pass(purpose, `connected ${label}database ${target.database}`) : fail(purpose, `connected ${label}database ${connected}`, `point apps/api/${envFile} at ${target.database}`))
    } catch { results.push(fail(purpose, `${label || 'test '}database ${identityLine(target)}`, `create the ${target.database} database; pnpm --filter @southneuhof/api ${migrateCmd}`)) }
  }

  for (const need of needs) {
    if (need === 'api' || need === 'web') {
      if (need === 'api' && !existsSync(resolve(apiRoot, 'node_modules'))) { results.push(fail('api', 'dependencies', 'pnpm install')); continue }
      let primary
      try { primary = readEnvFile(resolve(need === 'api' ? apiRoot : webRoot, '.env'), `apps/${need}/.env`) } catch (e) {
        results.push(fail(need, `${need} configuration`, 'pnpm setup:local'), fail(need, `${need} configuration detail`, redactSecrets(e.message))); continue
      }
      if (need === 'api' && ['API_PORT', 'DATABASE_URL', 'BETTER_AUTH_URL', 'APP_ORIGIN'].some((n) => !primary[n]?.trim())) { results.push(fail('api', 'required API values', 'edit apps/api/.env')); continue }
      try {
        const other = readEnvFile(resolve(need === 'api' ? webRoot : apiRoot, '.env'), `apps/${need === 'api' ? 'web' : 'api'}/.env`)
        const [apiEnv, webEnv] = need === 'api' ? [primary, other] : [other, primary]
        checkPortAndUrls(resolve(apiRoot, '.env'), apiEnv, resolve(webRoot, '.env'), webEnv)
      } catch (e) { results.push(fail(need, 'port and URL rules', redactSecrets(e.message))); continue }
      results.push(pass(need, need === 'api' ? 'dependencies and configuration' : 'web configuration'))
    } else if (need === 'test') {
      let checked
      try { checked = checkTestTarget({ apiRoot, env }) } catch (e) { results.push(fail('test', 'test target', redactSecrets(e.message))); continue }
      results.push(pass('test', `test target ${identityLine(checked.target)}`))
      await probeDb('test', '', checked.target, checked.configuration.DATABASE_URL, probes.queryDatabase, '.env.test', 'db:migrate:test')
    } else if (need === 'browser') {
      let e2e, exe
      try { e2e = getE2e() } catch (e) { results.push(fail('browser', 'e2e target', redactSecrets(e.message))); continue }
      results.push(pass('browser', `e2e target ${identityLine(e2e.target)}`))
      try { exe = probes.chromiumExecutable ? await probes.chromiumExecutable() : resolveChromiumExecutable() } catch {}
      if (!exe || !existsSync(exe)) { results.push(fail('browser', 'chromium executable', 'pnpm exec playwright install chromium')); continue }
      results.push(pass('browser', 'chromium executable present'))
      await probeDb('browser', 'e2e ', e2e.target, e2e.configuration.DATABASE_URL, probes.queryE2eDatabase, '.env.e2e', 'e2e:migrate')
    } else if (need === 'storage') {
      let e2e, endpoint
      try { e2e = getE2e() } catch { results.push(fail('storage', 'e2e storage target', 'declare S3_BUCKET in apps/api/.env.e2e')); continue }
      const cfg = e2e.configuration
      if (['S3_ENDPOINT', 'S3_ACCESS_KEY', 'S3_SECRET_KEY'].some((n) => !cfg[n]?.trim())) { results.push(fail('storage', 'e2e storage variables', 'configure S3_ENDPOINT, S3_ACCESS_KEY and S3_SECRET_KEY in apps/api/.env')); continue }
      try { endpoint = new URL(cfg.S3_ENDPOINT); if (!['http:', 'https:'].includes(endpoint.protocol)) throw new Error() } catch { results.push(fail('storage', 'e2e storage endpoint', 'set S3_ENDPOINT to an http(s) URL in apps/api/.env')); continue }
      results.push(pass('storage', `e2e storage target ${e2e.bucket}`))
      try {
        await (probes.headBucket ? probes.headBucket({ bucket: e2e.bucket, endpoint: cfg.S3_ENDPOINT }) : headBucket({ bucket: e2e.bucket, endpoint, accessKey: cfg.S3_ACCESS_KEY.trim(), secretKey: cfg.S3_SECRET_KEY.trim() }, AbortSignal.timeout(PROBE_TIMEOUT_MS)))
        results.push(pass('storage', `e2e bucket ${e2e.bucket}`))
      } catch { results.push(fail('storage', `e2e bucket ${e2e.bucket}`, `create the ${e2e.bucket} bucket in the S3 service`)) }
    }
  }
  return { needs, results }
}

export const formatResults = ({ needs, results }) => ({
  text: redactSecrets([`SCOPE ${needs.join(',')}`, ...results.map((r) => `${r.status} ${r.purpose} ${r.check} :: ${r.correction}`)].join('\n')),
  failed: results.filter((r) => r.status === 'FAIL').length,
})

export function setupLocal({ root = scriptRoot(), createSecret = () => randomBytes(32).toString('hex') } = {}) {
  if (!existsSync(resolve(root, 'package.json')) || !existsSync(resolve(root, 'apps/api')) || !existsSync(resolve(root, 'apps/web'))) throw new Error('Run pnpm setup:local from the repository root.')
  const [created, kept] = [[], []]
  for (const [template, destination] of setupPairs()) {
    const [src, dst] = [resolve(root, template), resolve(root, destination)]
    if (!existsSync(src)) throw new Error(`Template is missing: ${template}.`)
    let text
    try { text = readFileSync(src, 'utf8'); parseEnv(text) } catch { throw new Error(`Template is unsafe: ${template}.`) }
    if (existsSync(dst)) { readEnvFile(dst, destination); kept.push(destination); continue }
    mkdirSync(dirname(dst), { recursive: true })
    if (destination === 'apps/api/.env' && text.includes(API_SECRET_PLACEHOLDER)) text = text.replaceAll(API_SECRET_PLACEHOLDER, createSecret())
    writeFileSync(dst, text, { flag: 'wx' })
    created.push(destination)
  }
  return { created, kept }
}

export const helpText = () => `Usage: node scripts/local-environment.mjs <setup|preflight> [--needs ${VALID_NEEDS.join(',')}]\nsetup creates missing local env files without overwriting existing files.\npreflight is read-only (default: api,web). Lines: STATUS PURPOSE CHECK :: CORRECTION.`

async function main([op, ...rest]) {
  if (!op || op === '--help' || op === '-h') return console.log(helpText())
  const options = rest.filter((a) => a !== '--')
  if (op === 'setup') {
    if (options.length) throw new Error('setup takes no options. Use preflight --needs ... for checks.')
    let outcome
    try { outcome = setupLocal() } catch (e) { console.error(`FAIL setup ${redactSecrets(e.message)} :: fix the template or existing file, then rerun pnpm setup:local`); process.exitCode = 1; return }
    for (const f of outcome.created) console.log(`CREATED setup ${f}`)
    for (const f of outcome.kept) console.log(`KEPT setup ${f} :: edit it directly, setup never overwrites`)
    console.log('setup does NOT claim PostgreSQL, Chromium, or S3 are ready. Run pnpm module:preflight -- --needs api,web,test,browser,storage.')
    const { text, failed } = formatResults(await preflight(parseNeeds([]).needs, {}))
    console.log(text)
    if (failed) { console.log('Next: fix each FAIL correction above, then rerun pnpm setup:local.'); process.exitCode = 1 }
  } else if (op === 'preflight') {
    const { needs, help } = parseNeeds(options)
    if (help) return console.log(helpText())
    const { text, failed } = formatResults(await preflight(needs, {}))
    console.log(text)
    if (failed) process.exitCode = 1
  } else throw new Error(`Unknown operation: ${op}. Use setup, preflight, or --help.`)
}

if (process.argv[1] && isAbsolute(process.argv[1]) && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2).filter((a) => a !== '--')).catch((e) => { console.error(`FAIL local-environment ${redactSecrets(e.message)} :: rerun with --help`); process.exitCode = 1 })
}
