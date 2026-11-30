import type { APIContext, GetStaticPaths } from 'astro'
import manifest from '../../../../../packages/loom-m3-vue/registry.json'
import { registryFiles } from '../../../../../packages/loom-m3-vue/scripts/registry-files.mjs'

const sourceDirectory = '../../../../../packages/loom-m3-vue/'
const sources = import.meta.glob<string>([
  '../../../../../packages/loom-m3-vue/src/**/*.{vue,ts,css}',
  '!**/__tests__/**',
], { query: '?raw', import: 'default' })

export const getStaticPaths = (async () => {
  const files = await registryFiles(manifest, (path: string) => {
    const load = sources[sourceDirectory + path]
    if (!load) throw new Error(`Registry source missing for ${path}`)
    return load()
  })

  return files.map(({ name, content }) => ({ params: { item: name }, props: { content } }))
}) satisfies GetStaticPaths

export function GET({ props }: APIContext<{ content: string }>) {
  return new Response(props.content, { headers: { 'Content-Type': 'application/json; charset=utf-8' } })
}
