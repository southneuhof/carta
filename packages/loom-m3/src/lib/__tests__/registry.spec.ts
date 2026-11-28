import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { dirname, posix, resolve } from 'node:path'
import { expect, it } from 'vitest'

interface RegistryFile {
  path: string
  type: string
  target: string
  content: string
}

interface RegistryItem {
  name: string
  type: string
  dependencies: string[]
  registryDependencies: string[]
  files: RegistryFile[]
}

it('builds a registry index and complete installable payloads', () => {
  const packageRoot = resolve(import.meta.dirname, '../../..')
  execFileSync(process.execPath, [resolve(packageRoot, 'scripts/build-registry.mjs')])

  function readRegistryFile(name: string) {
    return JSON.parse(readFileSync(resolve(packageRoot, 'public/r', `${name}.json`), 'utf8'))
  }

  const manifest: { items: Pick<RegistryItem, 'name' | 'type'>[] } =
    JSON.parse(readFileSync(resolve(packageRoot, 'registry.json'), 'utf8'))
  const names = manifest.items.map(({ name }) => name)
  expect(new Set(names).size).toBe(names.length)
  const index = readRegistryFile('registry')
  expect(index).toMatchObject({
    $schema: 'https://shadcn-vue.com/schema/registry.json',
    name: 'loom-m3',
    homepage: expect.stringMatching(/^https:/),
  })

  expect(index.items.map(({ name }: RegistryItem) => name)).toEqual(names)
  expect(index.items).toHaveLength(38)

  const theme: RegistryItem = readRegistryFile('theme')
  const utils: RegistryItem = readRegistryFile('utils')
  const items: RegistryItem[] = names.map(readRegistryFile)
  const components = items.filter(({ type }) => type === 'registry:ui')

  expect(theme).toMatchObject({ name: 'theme', type: 'registry:style' })
  expect(utils).toMatchObject({
    name: 'utils',
    type: 'registry:lib',
    dependencies: ['tailwind-merge'],
    files: expect.arrayContaining([
      expect.objectContaining({ target: 'src/lib/cn.ts', content: expect.stringContaining('twMerge') }),
      expect.objectContaining({ target: 'src/lib/menu-classes.ts' }),
    ]),
  })

  for (const [index, item] of items.entries()) {
    expect(item).toMatchObject({
      ...manifest.items[index],
      $schema: 'https://shadcn-vue.com/schema/registry-item.json',
      title: expect.stringMatching(/\S/),
      description: expect.stringMatching(/\S/),
      dependencies: expect.any(Array),
      registryDependencies: expect.any(Array),
    })
    expect(item.files.length).toBeGreaterThan(0)
    for (const file of item.files) {
      expect(file).toMatchObject({
        path: expect.stringMatching(/\S/),
        type: expect.stringMatching(/^registry:/),
        target: expect.stringMatching(/\S/),
        content: expect.stringMatching(/\S/),
      })
      expect(file.content).toBe(readFileSync(resolve(packageRoot, file.path), 'utf8'))
    }
  }

  const entry = theme.files.find((file) => file.target === 'src/styles/theme.css')
  expect(entry).toBeDefined()
  const imports = [...(entry?.content ?? '').matchAll(/@import "\.\/([^"]+)"/g)]
  expect(imports.length).toBeGreaterThan(0)
  for (const [, path] of imports) {
    expect(theme.files).toContainEqual(expect.objectContaining({ target: `src/styles/${path}` }))
  }

  const itemsByReference = new Map(items.map((item) => [`@loom-m3/${item.name}`, item]))
  const importsFrom = (file: RegistryFile) => [...file.content.matchAll(/\bfrom ['"]([^'"]+)['"]/g)].map(([, specifier]) => specifier)

  for (const component of components) {
    const dependencies = new Set(component.files.flatMap(importsFrom)
      .filter((specifier) => !specifier.startsWith('.') && specifier !== 'vue'))
    expect([...component.dependencies].sort()).toEqual([...dependencies].sort())
    expect(component.registryDependencies).toEqual(expect.arrayContaining(['@loom-m3/theme', '@loom-m3/utils']))
    expect(component.files).toContainEqual(expect.objectContaining({
      target: `src/components/${component.name}/index.ts`,
    }))

    const installedFiles = [...component.files, ...component.registryDependencies.flatMap((reference) => {
      const dependency = itemsByReference.get(reference)
      expect(dependency, `${component.name} requires ${reference}`).toBeDefined()
      return dependency?.files ?? []
    })]
    const targets = new Set(installedFiles.map(({ target }) => target))
    for (const file of [...component.files, ...utils.files]) {
      for (const specifier of importsFrom(file).filter((specifier) => specifier.startsWith('.'))) {
        const target = posix.join(dirname(file.target), specifier)
        expect(
          [target, `${target}.ts`, `${target}/index.ts`].some((candidate) => targets.has(candidate)),
          `${file.target} imports ${specifier}`,
        ).toBe(true)
      }
    }
  }
})
