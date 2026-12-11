import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { generateRoutes, writeOpenApiFile } from '@southneuhof/sprindle/tooling'
import { compileApiContract } from '../src/openapi'

const root = fileURLToPath(new URL('../', import.meta.url))
await generateRoutes({ root, routesDir: 'src/routes' })
const { manifest: routeManifest } = await import('../.sprindle/routes.js')
await writeOpenApiFile(join(root, '.carta/openapi.json'), compileApiContract(routeManifest))
