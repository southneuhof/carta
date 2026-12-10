import { mkdir, rm, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const root = fileURLToPath(new URL('..', import.meta.url))
const generatedName = `.sprindle-build-${process.pid}-${randomUUID()}`
const generated = fileURLToPath(new URL(`../${generatedName}/`, import.meta.url))
try {
  await mkdir(generated, { recursive: true })
  const reuseRoutes = process.env.CARTA_TEST_ROUTES_READY === '1'
  if (!reuseRoutes) {
    const { compileRouteManifest } = await import('@southneuhof/sprindle/tooling')
    await compileRouteManifest(root, 'src/routes', `${generatedName}/routes.mjs`, false)
  }
  const manifest = reuseRoutes ? '../.sprindle-test/routes.mjs' : './routes.mjs'
  await writeFile(`${generated}application.ts`, `
import manifest from '${manifest}'
import { createApp } from '../src/create-app'
import { assertRouteEntitiesBound, bindRouteEntities } from '@southneuhof/sprindle/hono'
import { getDomainSchema } from '../src/db'
export { runWithAssetRequestUrl, storedAsset } from '../src/storage/assets'
bindRouteEntities(manifest, getDomainSchema().entities)
assertRouteEntitiesBound(manifest)
export const routeManifest = manifest
export const app = createApp(manifest)
export default app
`)
  await writeFile(`${generated}server.ts`, `
import { serve } from '@hono/node-server'
import { app } from './application'
import { closeDb } from '../src/db'
const port = Number(process.env.API_PORT)
if (!port) throw new Error('API_PORT is not set')
const server = serve({ fetch: app.fetch, port }, () => console.log('Listening on port ' + port))
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => server.close(() => {
    closeDb().catch((error) => {
      console.error(error)
      process.exitCode = 1
    })
  }))
}
`)
  await rm(`${root}dist`, { recursive: true, force: true })
  await build({
    entryPoints: { application: `${generated}application.ts`, server: `${generated}server.ts` },
    outdir: `${root}dist`,
    bundle: true,
    splitting: true,
    format: 'esm',
    platform: 'node',
    target: 'node24',
    external: ['pg-native', 'cloudflare:sockets', 'node:*'],
    banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
    minify: true,
    treeShaking: true,
    sourcemap: process.env.SOURCEMAP === '1',
    entryNames: '[name]',
    chunkNames: 'chunks/[name]-[hash]',
    outExtension: { '.js': '.mjs' },
  })
} finally {
  await rm(generated, { recursive: true, force: true })
}
