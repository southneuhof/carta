import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
if (!existsSync(fileURLToPath(import.meta.resolve('@southneuhof/sprindle/tooling')))) {
  execFileSync('pnpm', ['--filter', '@southneuhof/sprindle', 'build'], { cwd: root, stdio: 'inherit' })
}

const { compileOpenApi } = await import('@southneuhof/sprindle')
const { generateRoutes, writeOpenApiFile } = await import('@southneuhof/sprindle/tooling')
await generateRoutes({ root, routesDir: 'src/routes' })
const { manifest } = await import('../.sprindle/routes.js')
await writeOpenApiFile(join(root, '.carta/openapi.json'), compileOpenApi(manifest, { title: 'Carta API', version: '0.0.0' }))
