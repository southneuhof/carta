#!/usr/bin/env node
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../../', import.meta.url))
const contract = new URL('../../api/.sprindle/routes.ts', import.meta.url)
const result = spawnSync('pnpm', ['--filter', '@southneuhof/api', 'routes:build'], {
  cwd: root,
  stdio: 'inherit',
  shell: process.platform === 'win32',
})

if (result.error || result.status !== 0) {
  process.stderr.write(`routes-contract: routes:build failed${result.error ? `: ${result.error.message}` : '.'}\n`)
  process.exitCode = result.status ?? 1
} else if (!existsSync(contract)) {
  process.stderr.write('routes-contract: routes:build did not create apps/api/.sprindle/routes.ts.\n')
  process.exitCode = 1
}
