import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'

if (process.env.CARTA_TEST_ROUTES_READY !== '1' || !existsSync('.sprindle-test/routes.mjs')) {
  const compile = spawnSync('pnpm', ['run', 'routes:compile'], { stdio: 'inherit', shell: process.platform === 'win32' })
  if (compile.error) throw compile.error
  process.exitCode = compile.status ?? 1
}
