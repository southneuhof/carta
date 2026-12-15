#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { dirname, isAbsolute, resolve } from 'node:path'
import { createRequire } from 'node:module'
import { parseEnv } from 'node:util'
import { checkAppUrls, requiredPort } from './app-ports.mts'
import { fileURLToPath } from 'node:url'

export const PROBE_TIMEOUT_MS = 2000
export const VALID_NEEDS = ['api', 'web', 'test', 'browser', 'storage']
const SECRET_NAMES = new Set([
  'BETTER_AUTH_SECRET',
  'S3_ACCESS_KEY',
  'S3_SECRET_KEY',
  'CARTA_ADMIN_PASSWORD',
  'DATABASE_URL',
])
const API_SECRET_PLACEHOLDER = 'replace-with-at-least-32-random-characters'
const setupFiles = ['apps/api/.env', 'apps/web/.env', 'apps/api/.env.test', 'apps/api/.env.e2e']

export function scriptRoot() {
  return resolve(dirname(fileURLToPath(import.meta.url)), '..')
}

export function stripInlineSecrets(line) {
  const [name, ...rest] = line.split('=')
  if (rest.length && SECRET_NAMES.has(name.trim())) return `${name.trim()}=<redacted>`
  return line
}

export function redactSecrets(text) {
  return String(text)
    .split('\n')
    .map(stripInlineSecrets)
    .join('\n')
}

export { databaseIdentity } from '../apps/api/scripts/test-target.mjs'
import { checkE2eTarget, databaseIdentity } from '../apps/api/scripts/test-target.mjs'
import { headBucket } from '../apps/api/src/storage/s3.ts'

export function identityLine(identity) {
  if (!identity) return 'unknown target'
  return `${identity.hostname}:${identity.port}/${identity.database}`
}

function requiredField(configuration, name, fileLabel) {
  const value = configuration[name]?.trim()
  if (!value) throw new Error(`${fileLabel} must declare ${name}.`)
  return value
}

function fail(purpose, check, correction) {
  return { status: 'FAIL', purpose, check, correction }
}

function pass(purpose, check) {
  return { status: 'PASS', purpose, check, correction: '-' }
}

export function parseNeeds(argv) {
  const values = []
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index]
    if (argument === '--needs' || argument.startsWith('--needs=')) {
      const raw = argument === '--needs' ? (argv[index + 1] ?? '') : argument.slice('--needs='.length)
      if (argument === '--needs') index += 1
      if (!raw.trim()) throw new Error('--needs requires a comma-separated list: api,web,test,browser,storage.')
      values.push(...raw.split(',').map((part) => part.trim()))
    } else if (argument === '--help' || argument === '-h') {
      return { help: true }
    } else {
      throw new Error(`Unknown argument: ${argument}. Use --needs api,web,test,browser,storage or --help.`)
    }
  }
  if (!values.length) return { needs: ['api', 'web'] }
  const unknown = values.filter((value) => !VALID_NEEDS.includes(value))
  if (unknown.length) {
    throw new Error(`Unknown --needs value: ${unknown.join(', ')}. Use only: ${VALID_NEEDS.join(',')}.`)
  }
  const duplicates = values.filter((value, index) => values.indexOf(value) !== index)
  if (duplicates.length) {
    throw new Error(`Duplicate --needs value: ${[...new Set(duplicates)].join(', ')}.`)
  }
  return { needs: values }
}

export function checkPortAndUrls(apiEnvPath, apiConfiguration, webEnvPath, webConfiguration) {
  const apiPort = requiredField(apiConfiguration, 'API_PORT', 'apps/api/.env')
  const webPort = requiredField(webConfiguration, 'WEB_PORT', 'apps/web/.env')
  requiredPort(apiPort, 'API_PORT', 'apps/api/.env')
  requiredPort(webPort, 'WEB_PORT', 'apps/web/.env')
  const betterAuthUrl = requiredField(apiConfiguration, 'BETTER_AUTH_URL', 'apps/api/.env')
  const appOrigin = requiredField(apiConfiguration, 'APP_ORIGIN', 'apps/api/.env')
  const viteApiUrl = requiredField(webConfiguration, 'VITE_API_URL', 'apps/web/.env')
  return checkAppUrls({ apiPort, webPort, betterAuthUrl, appOrigin, viteApiUrl }, apiEnvPath, webEnvPath)
}

export function readEnvFile(path, label) {
  if (!existsSync(path)) throw new Error(`${label} is missing at ${path}. Run pnpm setup:local, then edit the file.`)
  const configuration = parseEnv(readFileSync(path, 'utf8'))
  for (const [name, value] of Object.entries(configuration)) {
    if (value.includes(API_SECRET_PLACEHOLDER)) {
      throw new Error(`${label} still has the template placeholder in ${name}. Replace it before running checks.`)
    }
  }
  return configuration
}

export function checkTestTarget({ apiRoot, env = process.env }) {
  const testPath = resolve(apiRoot, '.env.test')
  if (!existsSync(testPath)) throw new Error('apps/api/.env.test is missing. Run pnpm setup:local, then edit the file.')
  const configuration = parseEnv(readFileSync(testPath, 'utf8'))
  for (const key of ['DATABASE_URL', 'CARTA_DATABASE_PURPOSE', 'CARTA_TEST_DATABASE_NAME']) {
    if (!configuration[key]?.trim()) throw new Error(`apps/api/.env.test must explicitly declare ${key}.`)
    if (env[key] !== undefined && env[key] !== configuration[key]) {
      throw new Error(`The effective ${key} differs from apps/api/.env.test. Remove the inherited override.`)
    }
  }
  if (configuration.CARTA_DATABASE_PURPOSE !== 'test') {
    throw new Error('CARTA_DATABASE_PURPOSE must be test in apps/api/.env.test.')
  }
  const target = databaseIdentity(configuration.DATABASE_URL)
  if (
    target.database !== configuration.CARTA_TEST_DATABASE_NAME ||
    ['postgres', 'template0', 'template1'].includes(target.database)
  ) {
    throw new Error('The test database must match CARTA_TEST_DATABASE_NAME and must not be administrative.')
  }
  const developmentPath = resolve(apiRoot, '.env')
  if (existsSync(developmentPath)) {
    const development = parseEnv(readFileSync(developmentPath, 'utf8')).DATABASE_URL
    if (development && databaseIdentity(development).key === target.key) {
      throw new Error('The test target must be distinct from the development database in apps/api/.env.')
    }
  }
  return { target, configuration }
}

function checkApplication(need, apiRoot, webRoot) {
  const apiPath = resolve(apiRoot, '.env')
  const webPath = resolve(webRoot, '.env')
  const api = need === 'api'
  if (api && !existsSync(resolve(apiRoot, 'node_modules'))) return [fail(need, 'dependencies', 'pnpm install')]
  let config
  try {
    config = api ? readEnvFile(apiPath, 'apps/api/.env') : readEnvFile(webPath, 'apps/web/.env')
  } catch (error) {
    return [fail(need, `${need} configuration`, 'pnpm setup:local'), fail(need, `${need} configuration detail`, redactSecrets(error.message))]
  }
  if (api && ['API_PORT', 'DATABASE_URL', 'BETTER_AUTH_URL', 'APP_ORIGIN'].some(name => !config[name]?.trim())) {
    return [fail(need, 'required API values', 'edit apps/api/.env')]
  }
  try {
    checkPortAndUrls(apiPath, api ? config : readEnvFile(apiPath, 'apps/api/.env'), webPath, api ? readEnvFile(webPath, 'apps/web/.env') : config)
    return [pass(need, api ? 'dependencies and configuration' : 'web configuration')]
  } catch (error) {
    return [fail(need, 'port and URL rules', redactSecrets(error.message))]
  }
}

async function realDatabaseName({ connectionString, tracker }) {
  const { Pool } = createRequire(resolve(scriptRoot(), 'apps/api/package.json'))('pg')
  const pool = tracker.track('pg', new Pool({ connectionString, connectionTimeoutMillis: PROBE_TIMEOUT_MS }))
  try {
    const result = await pool.query('select current_database()')
    return result.rows[0]?.current_database
  } finally {
    await pool.end()
  }
}

function chromiumExecutable({ tracker }) {
  const { chromium } = createRequire(resolve(scriptRoot(), 'apps/web/package.json'))('@playwright/test')
  return tracker.track('chromium', chromium.executablePath())
}

async function checkDatabase(need, { target, configuration }, tracker) {
  const { probes } = tracker
  const browser = need === 'browser'
  const purpose = browser ? 'e2e' : 'test'
  const results = [pass(need, `${purpose} target ${identityLine(target)}`)]
  if (browser) {
    try {
      const executable = await (probes.chromiumExecutable ?? chromiumExecutable)({ tracker, kind: 'chromium' })
      if (!executable || !existsSync(executable)) throw new Error('Missing Chromium')
      results.push(pass(need, 'chromium executable present'))
    } catch {
      return [...results, fail(need, 'chromium executable', 'pnpm exec playwright install chromium')]
    } finally {
      tracker.noteClosed('chromium')
    }
  }
  const kind = browser ? 'pg-e2e' : 'pg-test'
  const query = (browser ? probes.queryE2eDatabase : probes.queryDatabase) ?? realDatabaseName
  try {
    const connected = await query({ connectionString: configuration.DATABASE_URL, ...target, tracker, kind })
    const check = `connected ${browser ? 'e2e ' : ''}database ${connected}`
    results.push(connected === target.database ? pass(need, check) : fail(need, check, `point apps/api/.env.${purpose} at ${target.database}`))
  } catch {
    const migrate = browser ? 'e2e:migrate' : 'db:migrate:test'
    results.push(fail(need, `${purpose} database ${identityLine(target)}`, `create the ${target.database} database; pnpm --filter @southneuhof/api ${migrate}`))
  } finally {
    tracker.noteClosed(kind)
  }
  return results
}

async function checkStorage({ bucket, configuration }, tracker) {
  const probe = tracker.probes.headBucket
  const { S3_ENDPOINT, S3_ACCESS_KEY, S3_SECRET_KEY } = configuration
  if (!S3_ENDPOINT?.trim() || !S3_ACCESS_KEY?.trim() || !S3_SECRET_KEY?.trim()) {
    return [fail('storage', 'e2e storage variables', 'configure S3_ENDPOINT, S3_ACCESS_KEY and S3_SECRET_KEY in apps/api/.env')]
  }
  const endpoint = URL.parse(S3_ENDPOINT)
  if (!endpoint || !['http:', 'https:'].includes(endpoint.protocol)) {
    return [fail('storage', 'e2e storage endpoint', 'set S3_ENDPOINT to an http(s) URL in apps/api/.env')]
  }
  const results = [pass('storage', `e2e storage target ${bucket}`)]
  try {
    if (probe) await probe({ bucket, endpoint: S3_ENDPOINT, tracker, kind: 's3' })
    else await headBucket({ bucket, endpoint, accessKey: S3_ACCESS_KEY.trim(), secretKey: S3_SECRET_KEY.trim() }, AbortSignal.timeout(PROBE_TIMEOUT_MS))
    results.push(pass('storage', `e2e bucket ${bucket}`))
  } catch {
    results.push(fail('storage', `e2e bucket ${bucket}`, `create the ${bucket} bucket in the S3 service`))
  } finally {
    tracker.noteClosed('s3')
  }
  return results
}

export async function preflight(needs, { root = scriptRoot(), env = process.env, probes = {} } = {}) {
  const opened = []
  const closed = []
  const tracker = {
    probes, opened, closed,
    track(kind, resource) {
      opened.push(kind)
      return resource
    },
    noteClosed(kind) { closed.push(kind) },
  }
  const results = []
  const apiRoot = resolve(root, 'apps/api')
  let e2e
  for (const need of needs) {
    if (need === 'api' || need === 'web') {
      results.push(...checkApplication(need, apiRoot, resolve(root, 'apps/web')))
      continue
    }
    let checked
    try {
      checked = need === 'test' ? checkTestTarget({ apiRoot, env }) : (e2e ??= checkE2eTarget({ apiRoot, env }))
    } catch (error) {
      results.push(need === 'storage'
        ? fail(need, 'e2e storage target', 'declare S3_BUCKET in apps/api/.env.e2e')
        : fail(need, need === 'test' ? 'test target' : 'e2e target', redactSecrets(error.message)))
      continue
    }
    const checks = need === 'storage' ? await checkStorage(checked, tracker) : await checkDatabase(need, checked, tracker)
    results.push(...checks)
  }
  return { needs, results, opened, closed }
}

export function formatResults({ needs, results }) {
  const lines = results.map(({ status, purpose, check, correction }) => `${status} ${purpose} ${check} :: ${correction}`)
  return {
    text: redactSecrets([`SCOPE ${needs.join(',')}`, ...lines].join('\n')),
    failed: results.filter(({ status }) => status === 'FAIL').length,
  }
}

export function setupLocal({ root = scriptRoot(), createSecret = () => randomBytes(32).toString('hex') } = {}) {
  if (!existsSync(resolve(root, 'package.json')) || !existsSync(resolve(root, 'apps/api')) || !existsSync(resolve(root, 'apps/web'))) {
    throw new Error('Run pnpm setup:local from the repository root.')
  }
  const created = []
  const kept = []
  for (const destination of setupFiles) {
    const template = `${destination}.example`
    const templatePath = resolve(root, template)
    const destinationPath = resolve(root, destination)
    if (!existsSync(templatePath)) throw new Error(`Template is missing: ${template}.`)
    let templateText
    try {
      templateText = readFileSync(templatePath, 'utf8')
      parseEnv(templateText)
    } catch {
      throw new Error(`Template is unsafe: ${template}.`)
    }
    if (existsSync(destinationPath)) {
      readEnvFile(destinationPath, destination)
      kept.push(destination)
      continue
    }
    mkdirSync(dirname(destinationPath), { recursive: true })
    let text = templateText
    if (destination === 'apps/api/.env' && text.includes(API_SECRET_PLACEHOLDER)) {
      text = text.replaceAll(API_SECRET_PLACEHOLDER, createSecret())
    }
    writeFileSync(destinationPath, text, { flag: 'wx' })
    created.push(destination)
  }
  return { created, kept }
}

export function helpText() {
  return [
    'Usage: node scripts/local-environment.mjs <setup|preflight> [--needs api,web,test,browser,storage]',
    '',
    'setup creates the four missing local files (apps/api/.env, apps/web/.env,',
    'apps/api/.env.test, apps/api/.env.e2e) from tracked templates without',
    'overwriting an existing file. It replaces the API secret placeholder only in',
    'a newly created apps/api/.env. It does not claim PostgreSQL, Chromium, or S3',
    'are ready; run preflight to check them.',
    '',
    'preflight is read-only. Default scope is api,web. Each line has the form',
    'STATUS PURPOSE CHECK CORRECTION. Checks: api (deps, API env, plan-016 port',
    'and URL rules); web (web env, plan-016 rules);',
    'test (guarded .env.test target plus select current_database()); browser (E2E',
    'guard, Chromium executable exists, E2E select current_database()); storage',
    '(E2E bucket guard plus one read-only bucket head). Database results print',
    'host, port and database name only, never credentials.',
    '',
    `Valid needs: ${VALID_NEEDS.join(',')}.`,
  ].join('\n')
}

async function main(argv) {
  const [operation, ...options] = argv
  if (!operation || operation === '--help' || operation === '-h') {
    console.log(helpText())
    return
  }
  if (operation === 'setup') {
    if (options.length) throw new Error('setup takes no options. Use preflight --needs ... for checks.')
    let outcome
    try {
      outcome = setupLocal()
    } catch (error) {
      console.error(`FAIL setup ${redactSecrets(error.message)} :: fix the template or existing file, then rerun pnpm setup:local`)
      process.exitCode = 1
      return
    }
    for (const file of outcome.created) console.log(`CREATED setup ${file}`)
    for (const file of outcome.kept) console.log(`KEPT setup ${file} :: edit it directly, setup never overwrites`)
    console.log('setup does NOT claim PostgreSQL, Chromium, or S3 are ready. Run pnpm module:preflight -- --needs api,web,test,browser,storage.')
  } else if (operation !== 'preflight') {
    throw new Error(`Unknown operation: ${operation}. Use setup, preflight, or --help.`)
  }
  const { needs, help } = parseNeeds(options)
  if (help) return console.log(helpText())
  const { text, failed } = formatResults(await preflight(needs))
  console.log(text)
  if (failed) {
    if (operation === 'setup') console.log('Next: fix each FAIL correction above, then rerun pnpm setup:local.')
    process.exitCode = 1
  }
}

const invoked = process.argv[1] && isAbsolute(process.argv[1]) && resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (invoked) {
  main(process.argv.slice(2).filter((argument) => argument !== '--')).catch((error) => {
    console.error(`FAIL local-environment ${redactSecrets(error.message)} :: rerun with --help`)
    process.exitCode = 1
  })
}
