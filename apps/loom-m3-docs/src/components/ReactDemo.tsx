import { lazy, Suspense, type ComponentType } from 'react'

const demos = import.meta.glob<ComponentType>('../../../loom-m3-react-workbench/src/demos/*.tsx', { import: 'default' })
const previews = new Map(Object.entries(demos).map(([path, load]) => [
  path,
  lazy(async () => ({ default: await load() })),
]))

export default function ReactDemo({ demo }: { demo: string }) {
  const Demo = previews.get(`../../../loom-m3-react-workbench/src/demos/${demo}.tsx`)
  if (!Demo) throw new Error(`Missing React demo for ${demo}`)

  return <Suspense><Demo /></Suspense>
}
