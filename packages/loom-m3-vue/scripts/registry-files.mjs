const serialize = (value) => JSON.stringify(value, null, 2) + '\n'

export async function registryFiles(manifest, readSource) {
  const entries = [...manifest.items, {
    name: 'all',
    type: 'registry:block',
    title: 'Loom M3 full catalog',
    registryDependencies: manifest.items.map(({ name }) => `@${manifest.name}/${name}`),
    files: [],
  }]
  const items = await Promise.all(entries.map(async (item) => ({
    $schema: 'https://shadcn-vue.com/schema/registry-item.json',
    dependencies: [],
    registryDependencies: [],
    ...item,
    files: await Promise.all(item.files.map(async (file) => ({
      ...file,
      content: await readSource(file.path),
    }))),
  })))

  return [
    { name: 'registry', content: serialize({ ...manifest, items: entries }) },
    ...items.map(item => ({ name: item.name, content: serialize(item) })),
  ]
}
