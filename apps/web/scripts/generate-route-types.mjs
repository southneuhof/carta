import { randomUUID } from 'node:crypto'
import { readFile, rename, rm } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import process from 'node:process'
import { runnerImport } from 'vite'
import { createRoutesContext, resolveOptions } from 'vue-router/unplugin'

const appRoot = resolve(fileURLToPath(new URL('..', import.meta.url)))
const root = resolve(process.argv[2] ?? appRoot)
const optionsPath = fileURLToPath(new URL('../src/router/file-routing/options.ts', import.meta.url))
const { module } = await runnerImport(optionsPath, { root: appRoot, configFile: false, envDir: false })
const navigationPath = resolve(root, 'src/manifest/navigation.ts')
const { module: manifest } = await runnerImport(navigationPath, { root: appRoot, configFile: false, envDir: false })
const options = module.fileRouteOptions(manifest.navigation)
const declaration = resolve(root, options.dts)
const temporary = `${declaration}.${randomUUID()}.tmp`
const context = createRoutesContext(resolveOptions({ ...options, dts: temporary, root, watch: false }))

try {
  await context.scanPages(false)
  const next = await readFile(temporary, 'utf8')
  const previous = await readFile(declaration, 'utf8').catch((error) => {
    if (error.code !== 'ENOENT') throw error
  })
  if (next !== previous) await rename(temporary, declaration)
} finally {
  await rm(temporary, { force: true })
}
