import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const defaultWorkspaceRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')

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

export function assembleCloudflareOutput({
  workspaceRoot = defaultWorkspaceRoot,
  outputDir = join(workspaceRoot, '.cloudflare', 'output'),
  apiBasePath = '/_api',
} = {}) {
  validateApiBasePath(apiBasePath)
  const webDistDir = join(workspaceRoot, 'apps', 'web', 'dist')
  const apiDistDir = join(workspaceRoot, 'apps', 'api', 'dist')
  const workerEntry = join(apiDistDir, 'cloudflare.mjs')

  if (!existsSync(webDistDir)) {
    throw new Error(`Missing web build directory: ${webDistDir}`)
  }
  if (!existsSync(workerEntry)) {
    throw new Error(`Missing API Cloudflare bundle: ${workerEntry}`)
  }

  rmSync(outputDir, { recursive: true, force: true })
  mkdirSync(outputDir, { recursive: true })

  const staticDir = join(outputDir, 'static')
  cpSync(webDistDir, staticDir, {
    recursive: true,
    filter: (source) => !source.endsWith('.gz') && !source.endsWith('.br'),
  })

  const workerDir = join(outputDir, 'worker')
  const workerFile = join(workerDir, 'cloudflare.mjs')
  mkdirSync(workerDir, { recursive: true })
  cpSync(workerEntry, workerFile)

  return { outputDir, staticDir, workerDir, workerFile }
}

export function buildCloudflare({
  workspaceRoot = defaultWorkspaceRoot,
  outputDir = join(workspaceRoot, '.cloudflare', 'output'),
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
  return assembleCloudflareOutput({ workspaceRoot, outputDir, apiBasePath: basePath })
}

const isMain = Boolean(process.argv[1]) && resolve(process.argv[1]) === fileURLToPath(import.meta.url)

if (isMain) {
  const args = new Set(process.argv.slice(2))
  const apiBasePath = process.env.CARTA_API_BASE_PATH ?? '/_api'
  buildCloudflare({ apiBasePath, skipBuild: args.has('--skip-build') })
}
