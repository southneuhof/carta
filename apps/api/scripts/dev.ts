import { spawn, type ChildProcess } from 'node:child_process'
import { basename, join, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { watchRoutes } from '@southneuhof/sprindle/tooling'
import { watch } from 'chokidar'

const root = fileURLToPath(new URL('../', import.meta.url))
const routesDir = 'src/routes'
const routesPrefix = join(root, routesDir) + sep
const source = watch([join(root, 'src'), join(root, '.env')], { ignoreInitial: true })
let server: { child: ChildProcess; closed: Promise<void> } | undefined
let timer: ReturnType<typeof setTimeout> | undefined
let restart = Promise.resolve()
let stopping = false

function startServer() {
  const child = spawn(process.execPath, ['--import', 'tsx', '--env-file-if-exists=.env', 'src/server.ts'], {
    cwd: root,
    stdio: 'inherit',
  })
  const closed = new Promise<void>((resolve) => {
    child.once('error', console.error)
    child.once('close', () => {
      if (server?.child === child) server = undefined
      resolve()
    })
  })
  server = { child, closed }
}

async function stopServer() {
  if (!server) return
  const { child, closed } = server
  child.kill('SIGTERM')
  const timeout = setTimeout(() => child.kill('SIGKILL'), 2000)
  await closed
  clearTimeout(timeout)
}

function scheduleRestart() {
  if (stopping) return
  clearTimeout(timer)
  timer = setTimeout(() => {
    restart = restart.then(async () => {
      if (stopping) return
      await stopServer()
      if (!stopping) startServer()
    })
  }, 100)
}

source.on('all', (event, path) => {
  if (event === 'addDir' || event === 'unlinkDir') return
  if (path.startsWith(routesPrefix) && ['+scope.ts', '+server.ts'].includes(basename(path))) return
  scheduleRestart()
})
source.on('error', console.error)

const routes = watchRoutes({ root, routesDir, onBuild: scheduleRestart })

async function stop(code: number) {
  if (stopping) return
  stopping = true
  clearTimeout(timer)
  await Promise.all([source.close(), routes.then((watcher) => watcher.close(), () => {}), restart])
  await stopServer()
  process.exitCode = code
}

process.on('SIGINT', () => void stop(130))
process.on('SIGTERM', () => void stop(143))
try {
  await routes
} catch (error) {
  console.error(error)
  await stop(1)
}
