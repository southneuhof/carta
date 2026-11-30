import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { registryFiles } from './registry-files.mjs'

const root = new URL('../', import.meta.url)
const output = new URL('public/r/', root)
const manifest = JSON.parse(await readFile(new URL('registry.json', root), 'utf8'))
const files = await registryFiles(manifest, path => readFile(new URL(path, root), 'utf8'))
await mkdir(output, { recursive: true })
await Promise.all(files.map(({ name, content }) => writeFile(new URL(`${name}.json`, output), content)))
