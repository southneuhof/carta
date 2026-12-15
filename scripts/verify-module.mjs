import { spawnSync } from 'node:child_process'
import { mkdirSync, readFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { resolve } from 'node:path'
import { parseArgs, stripVTControlCharacters } from 'node:util'
import { apiFilter, failureTail, runPnpm, webFilter } from './module-sync.mjs'

const options = {
  scope: { type: 'string', default: 'all' },
  'api-test': { type: 'string' }, 'skip-api-test': { type: 'boolean' },
  'web-test': { type: 'string' }, 'skip-web-unit': { type: 'boolean' },
  concurrency: { type: 'string' }, fast: { type: 'boolean' }, 'fail-fast': { type: 'boolean' }, help: { type: 'boolean' },
}
const nativeWarning = /^\s*\d+:\d+\s+warning\s+Review this native control against DESIGN\.md#controls-and-values\b.*vue\/no-restricted-syntax(?:-review)?\s*$/

function resolveScope(scope) {
  if (['all', 'web', 'api'].includes(scope)) return scope
  if (scope !== 'changed') throw new Error('Give all, web, api, or changed for --scope.')
  const git = (...args) => spawnSync('git', args, { encoding: 'utf8' })
  const status = git('status', '--porcelain=v1', '-z', '--untracked-files=all', '--no-renames')
  if (status.status !== 0) return 'all'
  const paths = status.stdout.split('\0').filter(Boolean).map((entry) => entry.slice(3))
  for (const base of ['@{upstream}', 'origin/main', 'main']) {
    const diff = git('diff', '--name-only', '--no-renames', '-z', `${base}...HEAD`, '--')
    if (diff.status === 0) { paths.push(...diff.stdout.split('\0').filter(Boolean)); break }
  }
  if (!paths.length) return 'all'
  return paths.every((p) => p.startsWith('apps/web/')) ? 'web' : paths.every((p) => p.startsWith('apps/api/')) ? 'api' : 'all'
}

function resolveConcurrency(raw) {
  if (raw === undefined) { const cpus = availableParallelism(); return Math.min(cpus, 3, Math.max(2, Math.floor(cpus / 2))) }
  const parsed = Number.parseInt(raw, 10)
  if (!Number.isFinite(parsed) || parsed < 1 || String(parsed) !== raw.trim()) throw new Error('Give a positive integer for --concurrency.')
  return parsed
}

async function main() {
  const { values } = parseArgs({ args: process.argv.slice(process.argv[2] === '--' ? 3 : 2), options })
  if (values.help) return console.log('Usage: pnpm verify:module [--scope <all|web|api|changed>] [--api-test <path> | --skip-api-test] [--web-test <path> | --skip-web-unit] [--concurrency <n>] [--fast] [--fail-fast]')
  if ((values['api-test'] !== undefined && (values['skip-api-test'] || !values['api-test'].trim())) ||
      (values['web-test'] !== undefined && (values['skip-web-unit'] || !values['web-test'].trim()))) {
    throw new Error('Give a nonempty focused test path or skip the suite.')
  }
  const concurrency = resolveConcurrency(values.concurrency)
  const scope = resolveScope(values.scope), verifyApi = scope !== 'web', verifyWeb = scope !== 'api'
  const outDir = resolve('.local/verification/verify-module')
  mkdirSync(outDir, { recursive: true })
  const env = { ...process.env, NODE_COMPILE_CACHE: process.env.NODE_COMPILE_CACHE ?? resolve('.local/cache/verify-module-node') }

  let failed = false
  const check = async ([name, command]) => {
    if (!command || (values['fail-fast'] && failed)) return { name, status: 'SKIP', log: '-' }
    const log = `${name}.log`, path = resolve(outDir, log), start = performance.now()
    console.log(`[start] ${name}`)
    const { code } = await runPnpm(command, { log: path, env: name === 'api-test' ? { ...env, CARTA_SKIP_ROUTES_BUILD: '1' } : env })
    console.log(`[${code ? 'fail' : 'pass'} ${((performance.now() - start) / 1000).toFixed(1)}s] ${name}`)
    if (code) failed = true
    const output = code || name === 'web-lint' ? stripVTControlCharacters(readFileSync(path, 'utf8')) : ''
    const detail = name === 'web-lint' ? `; native-control warnings: ${output.split('\n').filter((l) => nativeWarning.test(l)).length}` : ''
    return { name, status: code ? `FAIL (${code})${detail}` : `PASS${detail}`, log, code, output }
  }

  const prep = verifyApi ? ['api-build', ['exec', 'turbo', 'run', 'build', '--filter=@southneuhof/api']] : ['sprindle-build', ['--filter', '@southneuhof/sprindle', 'build']]
  const building = check(prep)
  const apiSuite = ['api-test', verifyApi && !values['skip-api-test'] && [...apiFilter, ...(values['api-test'] ? ['test:focused', '--', values['api-test']] : ['test'])]]
  const apiLint = ['api-lint', verifyApi && [...apiFilter, 'lint']]
  const webTypes = ['web-type-check', verifyWeb && [...webFilter, 'type-check']]
  const skipWebUnit = values['skip-web-unit'] || (values.fast && values['web-test'] === undefined)
  const webSuite = ['web-unit', verifyWeb && !skipWebUnit && [...webFilter, ...(values['web-test'] ? ['test:focused', '--', values['web-test']] : ['test:unit'])]]
  const surface = ['surface-architecture', verifyWeb && ['run', 'check:surface-architecture']]
  const webLint = ['web-lint', verifyWeb && [...webFilter, 'lint']]

  const early = verifyApi && concurrency > 1 && !values['fail-fast']
  if (!early) await building
  const checks = early ? [prep, surface, webLint, apiLint, apiSuite, webTypes, webSuite] : [prep, apiSuite, apiLint, webTypes, webSuite, surface, webLint]
  const results = new Array(checks.length)
  let next = 0
  await Promise.all(Array.from({ length: Math.min(concurrency, checks.length) }, async () => {
    while (next < checks.length) {
      const i = next++, step = checks[i]
      if (step === prep) results[i] = await building
      else if (step === apiSuite && (await building).code !== 0) results[i] = { name: 'api-test', status: 'SKIP', log: '-' }
      else { if (step === webTypes || step === webSuite) await building; results[i] = await check(step) }
    }
  }))

  console.log(`\nLogs: ${outDir}\n`)
  const width = Math.max(...results.map(({ status }) => status.length), 'Result'.length) + 2
  console.log(`${'Step'.padEnd(22)}${'Result'.padEnd(width)}Log`)
  for (const { name, status, log } of results) console.log(`${name.padEnd(22)}${status.padEnd(width)}${log}`)
  for (const { name, code, output } of results) if (code) { console.log(`\n${name} (last 35 lines)\n${failureTail(output)}`); process.exitCode = 1 }
}

try { await main() } catch (error) { console.error(`verify:module: ${error.message}`); process.exitCode = 1 }
