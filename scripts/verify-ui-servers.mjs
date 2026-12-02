import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { closeSync, existsSync, openSync, readdirSync, statSync, utimesSync } from 'node:fs'
import { resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

const host = (url) => url.hostname.replace(/^\[|\]$/g, '')
const port = (url) => Number(url.port || (url.protocol === 'https:' ? 443 : 80))
export const local = (url) => ['127.0.0.1', 'localhost', '::1'].includes(host(url))

function launch(log, command, args, cwd, vars) {
  const fd = openSync(log, 'w')
  try {
    const child = spawn(command, args, { cwd, env: { ...process.env, ...vars }, detached: true, stdio: ['ignore', fd, fd] })
    const task = { pid: child.pid, log }
    task.closed = once(child, 'close').then(([code, signal]) => task.result = signal ?? code, (error) => task.result = error.message)
    return task
  } finally { closeSync(fd) }
}

function send(pid, signal) {
  try { return process.kill(pid, signal) } catch (error) { if (error.code !== 'ESRCH') throw error; return false }
}

async function stop(tasks) {
  const pids = new Set(tasks.map(({ pid }) => pid).filter(Boolean))
  if (!pids.size) return
  function groups() {
    if (process.platform !== 'linux') return [...pids].map((pid) => process.platform === 'win32' ? pid : -pid).filter((pid) => send(pid, 0))
    const rows = execFileSync('ps', ['-e', '-o', 'pgid=,sid=,stat='], { encoding: 'utf8' }).trim().split('\n')
    return [...new Set(rows.flatMap((row) => {
      const [group, session, state] = row.trim().split(/\s+/)
      return pids.has(Number(session)) && !state.startsWith('Z') ? [-Number(group)] : []
    }))]
  }
  for (const signal of ['SIGTERM', 'SIGKILL']) {
    for (const group of groups()) send(group, signal)
    const deadline = Date.now() + 2_000
    while (groups().length && Date.now() < deadline) await delay(50)
  }
  if (groups().length) throw new Error('An owned process group did not stop.')
  await Promise.all(tasks.map(({ closed }) => closed))
}

async function startServers({ apiUrl, webUrl, start, preview, routes }, { root, api, web }, run, signal) {
  async function service(url, check, boot) {
    let task
    let deadline = AbortSignal.any([signal, AbortSignal.timeout(45_000)])
    while (!deadline.aborted) {
      if (task?.result !== undefined) throw new Error(`Server exited (${task.result}). See ${task.log}.`)
      const response = await fetch(check, { redirect: 'manual', signal: AbortSignal.any([deadline, AbortSignal.timeout(1_000)]) }).catch((error) => error.cause)
      await response?.body?.cancel()
      if (response?.status >= 200 && response.status < 400) return
      if (!task && start && local(url) && response?.code === 'ECONNREFUSED') {
        if (url.protocol !== 'http:') throw new Error(`Use HTTP to start a server at ${url.origin}.`)
        task = await boot()
        deadline = AbortSignal.any([signal, AbortSignal.timeout(45_000)])
      }
      await delay(200, undefined, { signal })
    }
    throw new Error(`HTTP readiness timed out at ${check}.${task ? ` See ${task.log}.` : ''}`)
  }
  async function prepare(name, ...args) {
    const { closed, log } = run(name, 'pnpm', args, root)
    const code = await closed
    if (code !== 0) throw new Error(`${name} failed (${code}). See ${log}.`)
  }
  await Promise.all([
    (start && local(apiUrl) || routes.some((route) => route.credentials)) && service(apiUrl, new URL('/health', apiUrl), async () => {
      const manifest = resolve(api, '.sprindle/routes.mjs')
      const source = resolve(api, 'src/routes')
      const modified = readdirSync(source, { recursive: true, withFileTypes: true }).reduce((latest, entry) =>
        Math.max(latest, statSync(resolve(entry.parentPath, entry.name)).mtimeMs), statSync(source).mtimeMs)
      if ((statSync(manifest, { throwIfNoEntry: false })?.mtimeMs ?? -1) < modified) {
        await prepare('routes-compile', '--filter', '@southneuhof/api', 'routes:compile', manifest)
        if (statSync(manifest).mtimeMs < modified) utimesSync(manifest, new Date(), Math.ceil(modified) / 1000)
      }
      return run('api', process.execPath, ['--env-file-if-exists=.env', '--import', 'tsx', 'src/server.ts'], api, {
        API_PORT: String(port(apiUrl)), BETTER_AUTH_URL: apiUrl.origin, APP_ORIGIN: webUrl.origin, SPRINDLE_ROUTE_MANIFEST: manifest,
      })
    }),
    service(webUrl, webUrl, async () => {
      if (!preview && !existsSync(resolve(root, 'packages/loom-m3-core/dist'))) await prepare('loom-build', '--filter', '@southneuhof/loom-m3-core', 'build')
      return run('web', process.execPath, ['node_modules/vite/bin/vite.js', ...(preview ? ['preview'] : []), '--host', host(webUrl), '--port', String(port(webUrl)), '--strictPort'], web, {
        WEB_PORT: String(port(webUrl)), VITE_API_URL: apiUrl.origin,
      })
    }),
  ])
}

export function ownServers(paths, outDir, signal) {
  const tasks = []
  const run = (name, ...args) => {
    signal.throwIfAborted()
    const task = launch(resolve(outDir, `${name}.log`), ...args)
    tasks.push(task)
    return task
  }
  return { start: (config) => startServers(config, paths, run, signal), close: () => stop(tasks) }
}
