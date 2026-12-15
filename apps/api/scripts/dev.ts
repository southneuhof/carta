import { spawn, type ChildProcess } from 'node:child_process'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { watch } from 'chokidar'

const root = fileURLToPath(new URL('../', import.meta.url))
const source = watch([join(root, 'src'), join(root, '.env')], { ignoreInitial: true })
let server: { child: ChildProcess; closed: Promise<void> } | undefined
let timer: ReturnType<typeof setTimeout> | undefined
let restart = Promise.resolve()
let stopping = false

const run = (args: string[]) => spawn(process.execPath, ['--import', 'tsx', ...args], { cwd: root, stdio: 'inherit' })

function startServer() {
  const child = run(['--env-file-if-exists=.env', 'src/server.ts'])
  const closed = new Promise<void>((resolve) => {
    child.once('error', console.error).once('close', () => { if (server?.child === child) server = undefined; resolve() })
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
      const built = await new Promise<boolean>((resolve, reject) => {
        run(['scripts/build-contract.ts']).once('error', reject).once('close', (code) => resolve(code === 0))
      })
      if (stopping || !built) return
      await stopServer()
      if (!stopping) startServer()
    }).catch(console.error)
  }, 100)
}

source.on('all', scheduleRestart).on('ready', scheduleRestart).on('error', console.error)

for (const [signal, code] of [['SIGINT', 130], ['SIGTERM', 143]] as const) {
  process.on(signal, () => {
    if (stopping) return
    stopping = true
    clearTimeout(timer)
    void source.close().then(() => restart).then(stopServer).finally(() => { process.exitCode = code })
  })
}
