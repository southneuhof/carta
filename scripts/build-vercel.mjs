import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { maybeRunBuildMigrations } from './build-migrate.mjs'

const defaultWorkspaceRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const API_BASE_PATH = '/_api'

export function assembleVercelOutput({
  workspaceRoot = defaultWorkspaceRoot,
  outputDir = join(workspaceRoot, '.vercel', 'output'),
} = {}) {
  const webDistDir = join(workspaceRoot, 'apps', 'web', 'dist')
  const vercelEntry = join(workspaceRoot, 'apps', 'api', 'dist', 'vercel.mjs')

  if (!existsSync(webDistDir)) throw new Error(`Missing web build directory: ${webDistDir}`)
  if (!existsSync(vercelEntry)) throw new Error(`Missing API Vercel bundle: ${vercelEntry}`)

  rmSync(outputDir, { recursive: true, force: true })
  mkdirSync(outputDir, { recursive: true })

  const staticDir = join(outputDir, 'static')
  cpSync(webDistDir, staticDir, {
    recursive: true,
    filter: (source) => !source.endsWith('.gz') && !source.endsWith('.br'),
  })

  const funcDir = join(outputDir, 'functions', '_api.func')
  mkdirSync(funcDir, { recursive: true })
  cpSync(vercelEntry, join(funcDir, 'vercel.mjs'))

  writeFileSync(
    join(funcDir, '.vc-config.json'),
    `${JSON.stringify(
      {
        runtime: 'nodejs24.x',
        handler: 'vercel.mjs',
        launcherType: 'Nodejs',
        shouldAddHelpers: false,
        supportsResponseStreaming: true,
      },
      null,
      2,
    )}\n`,
  )

  const configPath = join(outputDir, 'config.json')
  writeFileSync(
    configPath,
    `${JSON.stringify(
      {
        version: 3,
        routes: [
          { src: '^/_api(?:/(.*))?$', dest: `${API_BASE_PATH}?__carta_path=$1` },
          { handle: 'filesystem' },
          { src: '^/(.*)$', dest: '/index.html' },
        ],
      },
      null,
      2,
    )}\n`,
  )

  return { outputDir, staticDir, funcDir, configPath }
}

export function buildVercel({
  workspaceRoot = defaultWorkspaceRoot,
  outputDir = join(workspaceRoot, '.vercel', 'output'),
  skipBuild = false,
} = {}) {
  if (!skipBuild) {
    execFileSync('pnpm', ['--filter', '@southneuhof/api', 'build'], {
      cwd: workspaceRoot,
      stdio: 'inherit',
      env: process.env,
    })
    execFileSync('pnpm', ['--filter', '@southneuhof/framework-web', 'build'], {
      cwd: workspaceRoot,
      stdio: 'inherit',
      env: { ...process.env, VITE_API_URL: API_BASE_PATH, VITE_PRECOMPRESS: '0' },
    })
    maybeRunBuildMigrations({ workspaceRoot, env: process.env })
  }
  return assembleVercelOutput({ workspaceRoot, outputDir })
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  buildVercel({ skipBuild: process.argv.slice(2).includes('--skip-build') })
}
