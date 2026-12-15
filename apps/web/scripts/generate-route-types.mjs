import { randomUUID } from 'node:crypto'
import { readFile, rename, rm } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import process from 'node:process'

const appRoot = resolve(fileURLToPath(new URL('..', import.meta.url)))
const root = resolve(process.argv[2] ?? appRoot)
const optionsDir = resolve(appRoot, 'src/router/file-routing')
const optionsPath = resolve(optionsDir, 'options.ts')
const navigationPath = resolve(root, 'src/manifest/navigation.ts')
const declaration = resolve(root, 'src/route-map.d.ts')

async function readIfPresent(path) {
  return readFile(path, 'utf8').catch((error) => {
    if (error.code !== 'ENOENT') throw error
  })
}

const [{ runnerImport }, { createRoutesContext, resolveOptions }] = await Promise.all([import('vite'), import('vue-router/unplugin')])
const { module } = await runnerImport(optionsPath, { root: appRoot, configFile: false, envDir: false })
const { module: manifest } = await runnerImport(navigationPath, { root: appRoot, configFile: false, envDir: false })
const options = module.fileRouteOptions(manifest.navigation)
const suffix = `.${randomUUID()}.tmp`
const temporary = declaration + suffix
const context = createRoutesContext(resolveOptions({ ...options, dts: temporary, root, watch: false }))

try {
  await context.scanPages(false)
  const next = await readFile(temporary, 'utf8')
  const previous = await readIfPresent(declaration)
  if (next !== previous) await rename(temporary, declaration)
} finally {
  await rm(temporary, { force: true })
}
