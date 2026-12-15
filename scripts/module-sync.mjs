import { spawn } from 'node:child_process'
import { appendFileSync, closeSync, openSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs, stripVTControlCharacters } from 'node:util'

export const apiFilter = ['--filter', '@southneuhof/api']
export const webFilter = ['--filter', '@southneuhof/framework-web']
const pnpmNoise = /^\s*\[?(?:ELIFECYCLE|ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL)\b/

export function failureTail(raw, limit = 35) {
  const lines = stripVTControlCharacters(raw).trimEnd().split('\n')
  const end = lines.findLastIndex((line) => line.trim() && !pnpmNoise.test(line)) + 1
  return lines.slice(Math.max(0, end - limit), end).filter((line) => !pnpmNoise.test(line)).join('\n')
}

export function runPnpm(args, { log, env = process.env } = {}) {
  const fd = log ? openSync(log, 'w') : undefined
  let child
  try { child = spawn('pnpm', args, { env, stdio: fd !== undefined ? ['ignore', fd, fd] : ['ignore', 'pipe', 'pipe'] }) }
  finally { if (fd !== undefined) closeSync(fd) }
  const chunks = []
  if (!log) for (const s of [child.stdout, child.stderr]) s.on('data', (c) => chunks.push(c))
  return new Promise((done) => {
    let error
    child.once('error', (reason) => { error = reason })
    child.once('close', (status, signal) => {
      const note = error?.message ?? (signal ? `Terminated by ${signal}.` : '')
      if (note && log) appendFileSync(log, `\n${note}\n`)
      else if (note) chunks.push(Buffer.from(`\n${note}\n`))
      done({ code: status ?? 1, output: log ? '' : Buffer.concat(chunks).toString('utf8') })
    })
  })
}

export function planSteps(args) {
  const { values: { generate, db, 'skip-db': skipDb } } = parseArgs({
    args: args[0] === '--' ? args.slice(1) : args,
    options: { generate: { type: 'string' }, db: { type: 'boolean' }, 'skip-db': { type: 'boolean' } },
  })
  if (generate !== undefined && !generate.trim()) throw new Error('Give a nonempty name for --generate.')
  const steps = []
  if (generate) steps.push(['db:generate', [...apiFilter, 'exec', 'drizzle-kit', 'generate', '--name', generate]])
  if (!skipDb && (db || generate)) for (const name of ['db:migrate', 'db:migrate:test', 'db:seed', 'db:seed:test']) steps.push([name, [...apiFilter, name]])
  return [...steps, ['contract:build', [...apiFilter, 'contract:build']], ['routes:generate', [...webFilter, 'routes:generate']]]
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  try {
    for (const [name, args] of planSteps(process.argv.slice(2))) {
      const start = performance.now()
      const { code, output } = await runPnpm(args)
      const seconds = ((performance.now() - start) / 1000).toFixed(1)
      if (code === 0) console.log(`[pass ${seconds}s] ${name}`)
      else { console.error(`[fail ${seconds}s] ${name}\n${failureTail(output)}`); process.exitCode = code; break }
    }
  } catch (error) { console.error(`module:sync: ${error.message}`); process.exitCode = 1 }
}
