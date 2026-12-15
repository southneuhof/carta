import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { glob, mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import process from 'node:process'

const appRoot = resolve(fileURLToPath(new URL('..', import.meta.url)))
const root = resolve(process.argv[2] ?? appRoot)
const optionsPath = resolve(appRoot, 'src/router/file-routing.ts')
const navigationPath = resolve(root, 'src/manifest/navigation.ts')
const routesDir = resolve(root, 'src/routes')
const declaration = resolve(root, 'src/route-map.d.ts')
const cache = resolve(root, 'node_modules/.cache/carta-route-types.sha256')

const readIfPresent = (path) =>
  readFile(path, 'utf8').catch((error) => {
    if (error.code !== 'ENOENT') throw error
  })

const routes = []
for await (const path of glob('**/*.{route,layout}.vue', { cwd: routesDir })) routes.push(path)
routes.sort()
const inputs = [navigationPath, optionsPath, fileURLToPath(import.meta.url), ...routes.map((path) => resolve(routesDir, path))]
const [cached, contents] = await Promise.all([readIfPresent(cache), Promise.all(inputs.map((path) => readFile(path, 'utf8')))])
const hash = createHash('sha256')
  .update(JSON.stringify([routes, contents]))
  .digest('hex')
if (cached === hash && existsSync(declaration)) process.exit(0)

const [{ runnerImport }, { createRoutesContext, resolveOptions }] = await Promise.all([import('vite'), import('vue-router/unplugin')])
const { module } = await runnerImport(optionsPath, { root: appRoot, configFile: false, envDir: false })
const { module: manifest } = await runnerImport(navigationPath, { root: appRoot, configFile: false, envDir: false })
const context = createRoutesContext(resolveOptions({ ...module.fileRouteOptions(manifest.navigation), dts: declaration, root, watch: false }))
await context.scanPages(false)
await mkdir(dirname(cache), { recursive: true })
await writeFile(cache, hash)
