import { spawn, spawnSync } from 'node:child_process'
import { appendFileSync, closeSync, mkdirSync, openSync, readFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { resolve } from 'node:path'
import { parseArgs, stripVTControlCharacters } from 'node:util'

const [api, web] = [['--filter', '@southneuhof/api'], ['--filter', '@southneuhof/framework-web']]
const options = {
  scope: { type: 'string', default: 'all' }, 'api-test': { type: 'string' }, 'skip-api-test': { type: 'boolean' },
  'web-test': { type: 'string' }, 'skip-web-unit': { type: 'boolean' }, concurrency: { type: 'string' },
  fast: { type: 'boolean' }, 'fail-fast': { type: 'boolean' }, help: { type: 'boolean' },
}

function resolveScope(scope) {
  if (['all', 'web', 'api'].includes(scope)) return scope
  if (scope !== 'changed') throw new Error('Give all, web, api, or changed for --scope.')
  const git = (...args) => spawnSync('git', args, { encoding: 'utf8' })
  const status = git('status', '--porcelain=v1', '-z', '--untracked-files=all', '--no-renames')
  if (status.status !== 0) return 'all'
  const paths = status.stdout.split('\0').filter(Boolean).map((e) => e.slice(3))
  for (const base of ['@{upstream}', 'origin/main', 'main']) {
    const diff = git('diff', '--name-only', '--no-renames', '-z', `${base}...HEAD`, '--')
    if (diff.status === 0) { paths.push(...diff.stdout.split('\0').filter(Boolean)); break }
  }
  if (!paths.length) return 'all'
  return paths.every((p) => p.startsWith('apps/web/')) ? 'web' : paths.every((p) => p.startsWith('apps/api/')) ? 'api' : 'all'
}

async function runStep(name, command, outDir, env) {
  if (!command) return { name, status: 'SKIP', log: '-' }
  const log = `${name}.log`
  const path = resolve(outDir, log)
  const start = performance.now()
  console.log(`[start] ${name}`)
  const fd = openSync(path, 'w')
  let child
  try { child = spawn('pnpm', command, { env, stdio: ['ignore', fd, fd] }) } finally { closeSync(fd) }
  const code = await new Promise((done) => {
    let err
    child.once('error', (r) => { err = r }).once('close', (s, sig) => { if (err || sig) appendFileSync(path, `\n${err?.message ?? `Terminated by ${sig}`}\n`); done(s ?? 1) })
  })
  console.log(`[${code ? 'fail' : 'pass'} ${((performance.now() - start) / 1000).toFixed(1)}s] ${name}`)
  const output = code || name === 'web-lint' ? stripVTControlCharacters(readFileSync(path, 'utf8')) : ''
  const warnings = name === 'web-lint' ? output.split('\n').filter((l) => /^\s*\d+:\d+\s+warning\s+Review this native control against DESIGN\.md#controls-and-values\b.*vue\/no-restricted-syntax(?:-review)?\s*$/.test(l)).length : 0
  const detail = name === 'web-lint' ? `; native-control warnings: ${warnings}` : ''
  return { name, status: code ? `FAIL (${code})${detail}` : `PASS${detail}`, log, code, output }
}

async function main() {
  const { values } = parseArgs({ args: process.argv.slice(process.argv[2] === '--' ? 3 : 2), options })
  if (values.help) return console.log('Usage: pnpm verify:module [--scope <all|web|api|changed>] [--api-test <path> | --skip-api-test] [--web-test <path> | --skip-web-unit] [--concurrency <n>] [--fast] [--fail-fast]')
  if ((values['api-test'] !== undefined && (values['skip-api-test'] || !values['api-test'].trim())) ||
      (values['web-test'] !== undefined && (values['skip-web-unit'] || !values['web-test'].trim()))) throw new Error('Give a nonempty focused test path or skip the suite.')
  const cpus = availableParallelism()
  const concurrency = values.concurrency === undefined ? Math.min(cpus, 3, Math.max(2, Math.floor(cpus / 2))) : Number.parseInt(values.concurrency, 10)
  if (values.concurrency !== undefined && (!Number.isFinite(concurrency) || concurrency < 1 || String(concurrency) !== values.concurrency.trim())) throw new Error('Give a positive integer for --concurrency.')
  const scope = resolveScope(values.scope)
  const [verifyApi, verifyWeb] = [scope !== 'web', scope !== 'api']
  const outDir = resolve('.local/verification/verify-module')
  mkdirSync(outDir, { recursive: true })
  const env = { ...process.env, NODE_COMPILE_CACHE: process.env.NODE_COMPILE_CACHE ?? resolve('.local/cache/verify-module-node') }
  let failed = false
  const check = async ([name, cmd]) => {
    const res = await runStep(name, values['fail-fast'] && failed ? null : cmd, outDir, name === 'api-test' ? { ...env, CARTA_SKIP_ROUTES_BUILD: '1' } : env)
    if (res.code) failed = true
    return res
  }
  const prep = verifyApi ? ['api-build', ['exec', 'turbo', 'run', 'build', '--filter=@southneuhof/api']] : ['sprindle-build', ['--filter', '@southneuhof/sprindle', 'build']]
  const building = check(prep)
  const surface = ['surface-architecture', verifyWeb && ['run', 'check:surface-architecture']]
  const apiSuite = ['api-test', verifyApi && !values['skip-api-test'] && [...api, ...(values['api-test'] ? ['test:focused', '--', values['api-test']] : ['test'])]]
  const apiLint = ['api-lint', verifyApi && [...api, 'lint']]
  const webTypes = ['web-type-check', verifyWeb && [...web, 'type-check']]
  const webSuite = ['web-unit', verifyWeb && !(values['skip-web-unit'] || (values.fast && values['web-test'] === undefined)) && [...web, ...(values['web-test'] ? ['test:focused', '--', values['web-test']] : ['test:unit'])]]
  const webLint = ['web-lint', verifyWeb && [...web, 'lint']]
  const early = verifyApi && concurrency > 1 && !values['fail-fast']
  if (!early) await building
  const checks = early ? [prep, surface, webLint, apiLint, apiSuite, webTypes, webSuite] : [prep, apiSuite, apiLint, webTypes, webSuite, surface, webLint]
  const results = new Array(checks.length)
  let next = 0
  await Promise.all(Array.from({ length: Math.min(concurrency, checks.length) }, async () => {
    while (next < checks.length) {
      const i = next++, step = checks[i]
      results[i] = step === prep ? await building : step === apiSuite && (await building).code !== 0 ? await check(['api-test', false]) : (step === webTypes || step === webSuite ? (await building, await check(step)) : await check(step))
    }
  }))
  console.log(`\nLogs: ${outDir}\n`)
  const width = Math.max(...results.map(({ status }) => status.length), 'Result'.length) + 2
  console.log(`${'Step'.padEnd(22)}${'Result'.padEnd(width)}Log`)
  for (const { name, status, log } of results) console.log(`${name.padEnd(22)}${status.padEnd(width)}${log}`)
  for (const { name, code, output } of results) {
    if (!code) continue
    const lines = output.trimEnd().split('\n')
    const end = lines.findLastIndex((l) => l.trim() && !/^\s*\[?(?:ELIFECYCLE|ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL)\b/.test(l)) + 1
    console.log(`\n${name} (last 35 lines)\n${lines.slice(Math.max(0, end - 35), end).join('\n')}`)
    process.exitCode = 1
  }
}

main().catch((e) => { console.error(`verify:module: ${e.message}`); process.exitCode = 1 })
