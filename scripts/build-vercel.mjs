import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const defaultWorkspaceRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function validateApiBasePath(apiBasePath) {
  if (typeof apiBasePath !== 'string' || apiBasePath.trim() !== apiBasePath || !apiBasePath.startsWith('/')) {
    throw new Error('apiBasePath must start with "/".')
  }
  if (apiBasePath.length <= 1 || apiBasePath.endsWith('/')) {
    throw new Error('apiBasePath must be a non-root path without a trailing slash.')
  }
  if (apiBasePath.includes('?') || apiBasePath.includes('#') || apiBasePath.includes('//')) {
    throw new Error('apiBasePath contains invalid characters.')
  }
  if (apiBasePath.split('/').includes('..')) {
    throw new Error('apiBasePath must not contain ".." segments.')
  }
  return apiBasePath
}

export function assembleVercelOutput({
  workspaceRoot = defaultWorkspaceRoot,
  outputDir = join(workspaceRoot, '.vercel', 'output'),
  apiBasePath = '/_api',
} = {}) {
  const basePath = validateApiBasePath(apiBasePath)
  const webDistDir = join(workspaceRoot, 'apps', 'web', 'dist')
  const apiDistDir = join(workspaceRoot, 'apps', 'api', 'dist')
  const vercelEntry = join(apiDistDir, 'vercel.mjs')

  if (!existsSync(webDistDir)) {
    throw new Error(`Missing web build directory: ${webDistDir}`)
  }
  if (!existsSync(vercelEntry)) {
    throw new Error(`Missing API Vercel bundle: ${vercelEntry}`)
  }

  rmSync(outputDir, { recursive: true, force: true })
  mkdirSync(outputDir, { recursive: true })

  const staticDir = join(outputDir, 'static')
  cpSync(webDistDir, staticDir, {
    recursive: true,
    filter: (source) => !source.endsWith('.gz') && !source.endsWith('.br'),
  })

  const funcName = basePath.slice(1)
  const funcDir = join(outputDir, 'functions', `${funcName}.func`)
  mkdirSync(funcDir, { recursive: true })
  cpSync(vercelEntry, join(funcDir, 'vercel.mjs'))

  const chunksDir = join(apiDistDir, 'chunks')
  if (existsSync(chunksDir)) {
    cpSync(chunksDir, join(funcDir, 'chunks'), { recursive: true })
  }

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

  const escapedBasePath = escapeRegex(basePath)
  const configPath = join(outputDir, 'config.json')
  writeFileSync(
    configPath,
    `${JSON.stringify(
      {
        version: 3,
        routes: [
          { src: `^${escapedBasePath}(?:/(.*))?$`, dest: `${basePath}?__carta_path=$1` },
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
  apiBasePath = '/_api',
  skipBuild = false,
} = {}) {
  const basePath = validateApiBasePath(apiBasePath)
  if (!skipBuild) {
    execFileSync('pnpm', ['--filter', '@southneuhof/api', 'build'], {
      cwd: workspaceRoot,
      stdio: 'inherit',
      env: process.env,
    })
    execFileSync('pnpm', ['--filter', '@southneuhof/framework-web', 'build'], {
      cwd: workspaceRoot,
      stdio: 'inherit',
      env: { ...process.env, VITE_API_URL: basePath },
    })
  }
  return assembleVercelOutput({ workspaceRoot, outputDir, apiBasePath: basePath })
}

const isMain = Boolean(process.argv[1]) && resolve(process.argv[1]) === fileURLToPath(import.meta.url)

if (isMain) {
  const args = new Set(process.argv.slice(2))
  const apiBasePath = process.env.CARTA_API_BASE_PATH ?? '/_api'
  buildVercel({ apiBasePath, skipBuild: args.has('--skip-build') })
}
