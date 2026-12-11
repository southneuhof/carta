import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const cwd = fileURLToPath(new URL('../', import.meta.url))
for (const args of [
  ['--filter', '@southneuhof/api', 'routes:build'],
  ['exec', 'tsc', '-p', 'tsconfig.json', '--noEmit', '--singleThreaded'],
]) {
  const { error, status } = spawnSync('pnpm', args, { cwd, stdio: 'inherit', shell: process.platform === 'win32' })
  if (error) console.error(error.message)
  if (status !== 0) process.exit(status ?? 1)
}
