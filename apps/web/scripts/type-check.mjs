import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { syncApiContract } from './sync-api-contract.mjs'

const webRoot = fileURLToPath(new URL('../', import.meta.url))
const vueTscBin = join(webRoot, 'node_modules/.bin/vue-tsc')

await syncApiContract()
const routes = spawnSync(process.execPath, [join(webRoot, 'scripts/generate-route-types.mjs')], { cwd: webRoot, stdio: 'inherit' })
if (routes.status !== 0) process.exit(routes.status ?? 1)

const check = spawnSync(vueTscBin, ['--noEmit', '--incremental', '-p', 'tsconfig.vitest.json'], { cwd: webRoot, stdio: 'inherit' })
if (check.error) throw check.error
process.exit(check.status ?? 0)
