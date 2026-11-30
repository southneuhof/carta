import { execFileSync } from 'node:child_process'
import { mkdir, rename, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const generator = new URL('../../../packages/loom-m3-vue/scripts/generate-catalog.mjs', import.meta.url)
const generated = new URL('../.generated/', import.meta.url)
const temporary = new URL(`catalog-${process.pid}.json`, generated)
const catalog = execFileSync(process.execPath, [fileURLToPath(generator), '--json'])

await mkdir(generated, { recursive: true })
await writeFile(temporary, catalog)
await rename(temporary, new URL('catalog.json', generated))
