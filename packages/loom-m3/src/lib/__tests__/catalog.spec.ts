import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, it } from 'vitest'
import { parse } from 'yaml'
import manifest from '../../../registry.json'

const packageRoot = resolve(import.meta.dirname, '../../..')

it('keeps the published catalog current and lists every UI registry item', () => {
  execFileSync(process.execPath, [
    resolve(packageRoot, 'scripts/generate-catalog.mjs'),
    '--check',
  ], { timeout: 20_000 })

  const catalog = readFileSync(resolve(packageRoot, 'CATALOG.md'), 'utf8')
  const catalogItems = new Set([...catalog.matchAll(/^\| `@loom-m3\/([\w-]+)` \|/gm)].map((match) => match[1]))
  const uiItems = manifest.items.filter((item) => item.type === 'registry:ui').map((item) => item.name)
  expect(catalogItems).toEqual(new Set(uiItems))
})

it('provides valid skill frontmatter and uses published registry names', () => {
  const skill = readFileSync(resolve(packageRoot, 'skills/loom-m3/SKILL.md'), 'utf8')
  const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(skill)
  expect(frontmatter).not.toBeNull()
  const metadata: unknown = parse(frontmatter?.[1] ?? '')
  expect(metadata).toMatchObject({
    name: 'loom-m3',
    description: expect.stringMatching(/^(?=[\s\S]{1,1024}$)\s*\S[\s\S]*$/),
  })

  const registryItems = new Set(manifest.items.map((item) => item.name))
  const references = [...skill.matchAll(/@loom-m3\/([\w-]+)/g)].map((match) => match[1])
  expect(references.length).toBeGreaterThan(0)
  expect(references.filter((name) => !registryItems.has(name))).toEqual([])
})
