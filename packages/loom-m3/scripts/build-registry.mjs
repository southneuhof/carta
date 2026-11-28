import { mkdir, readFile, writeFile } from 'node:fs/promises'

const root = new URL('../', import.meta.url)
const manifest = JSON.parse(await readFile(new URL('registry.json', root), 'utf8'))
const output = new URL('public/r/', root)

const items = await Promise.all(manifest.items.map(async (item) => ({
  $schema: 'https://shadcn-vue.com/schema/registry-item.json',
  dependencies: [],
  registryDependencies: [],
  ...item,
  files: await Promise.all(item.files.map(async (file) => ({
    ...file,
    content: await readFile(new URL(file.path, root), 'utf8'),
  }))),
})))

await mkdir(output, { recursive: true })
await Promise.all(items.map((item) =>
  writeFile(new URL(`${item.name}.json`, output), JSON.stringify(item, null, 2) + '\n'),
))
await writeFile(new URL('registry.json', output), JSON.stringify(manifest, null, 2) + '\n')
