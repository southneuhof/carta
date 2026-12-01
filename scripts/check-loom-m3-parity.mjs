import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parseArgs } from 'node:util'

const { values } = parseArgs({
  options: {
    manifest: { type: 'string' },
    root: { type: 'string' },
  },
})
const ASTRO_EXCLUDED_EXPORTS = ['TooltipProvider']
const root = resolve(values.root ?? resolve(import.meta.dirname, '..'))
const manifestPath = values.manifest ?? resolve(root, 'packages/loom-m3-core/m3-manifest.json')
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
const packages = ['core', 'vue', 'astro']
const sources = new Map()
const missingByPackage = new Map([...packages, 'web'].map((target) => [target, new Map()]))
const variantIds = new Set(manifest.flatMap(({ family, variants }) =>
  variants.map(({ id }) => `${family}:${id}`)
))

function readSource(file) {
  if (!sources.has(file)) {
    try {
      sources.set(file, readFileSync(resolve(root, file), 'utf8'))
    } catch (error) {
      if (!['ENOENT', 'ENOTDIR', 'EISDIR'].includes(error.code)) throw error
      sources.set(file, undefined)
    }
  }
  return sources.get(file)
}

function checkComponentExports() {
  const vueEntry = readSource('packages/loom-m3-vue/src/index.ts')
  const vue = [...vueEntry.matchAll(/^export \* from '\.\/components\/([^']+)'/gm)]
    .flatMap(([, family]) => Array.from(
      readSource(`packages/loom-m3-vue/src/components/${family}/index.ts`).matchAll(/^export \{ default as (\w+) \} from /gm),
      ([, name]) => name,
    )).sort()
  const react = Array.from(
    readSource('packages/loom-m3-react/src/index.ts').matchAll(/^export \{ ([^}]+) \} from '\.\/components\//gm),
    ([, list]) => list.split(', ').filter(name => !name.startsWith('type ')),
  ).flat().sort()
  const astro = Array.from(
    readSource('packages/loom-m3-astro/index.ts').matchAll(/^export \{ default as (\w+) \} from /gm),
    ([, name]) => name,
  ).sort()
  assert.equal(vue.length, 121, 'Vue component export count')
  assert.deepEqual(react, vue, 'React component exports must match Vue')
  for (const name of ASTRO_EXCLUDED_EXPORTS) assert.ok(vue.includes(name), `Unknown framework-only export ${name}`)
  assert.deepEqual(astro, vue.filter(name => !ASTRO_EXCLUDED_EXPORTS.includes(name)), 'Astro component exports must match Vue except framework-only exports')
  console.log(`Component exports: ${vue.length} Vue, ${react.length} React, ${astro.length} Astro.`)
}

const rippleFile = 'packages/loom-m3-core/src/dom/ripple.ts'
const rippleSource = readSource(rippleFile) ?? ''
const rippleFamilies = new Set(Array.from(
  rippleSource.matchAll(/^\s*'[^']+':\s*\['([^']+)',\s*'[^']+',\s*'(?:un)?bounded'\],?$/gm),
  ([, family]) => family,
))
const missingRipple = new Set()

for (const { id, family, variants, replacedBy, ripple } of manifest) {
  if (ripple && !rippleFamilies.has(family)) missingRipple.add(`${family}:ripple`)
  if (variants.length === 0 && !replacedBy) {
    throw new Error(`Missing variants for ${id}`)
  }
  if (replacedBy && !variantIds.has(replacedBy)) {
    throw new Error(`Unknown replacement for ${id}: ${replacedBy}`)
  }
  for (const variant of variants) {
    const label = `${family}:${variant.id}`
    for (const target of packages) {
      const proofs = [variant[target]].flat()
      if (proofs.length === 0) throw new Error(`Missing ${target} proof for ${label}`)
      for (const { file, match } of proofs) {
        if (typeof file !== 'string' || !file || typeof match !== 'string') {
          throw new Error(`Invalid ${target} proof for ${label}`)
        }
        const pattern = new RegExp(match)
        const source = readSource(file)
        if (source !== undefined && pattern.test(source)) continue

        const owner = file.startsWith('packages/loom-m3-web/') ? 'web' : target
        const files = missingByPackage.get(owner)
        if (!files.has(file)) files.set(file, new Set())
        files.get(file).add(label)
      }
    }
  }
}

if (missingRipple.size) missingByPackage.get('core').set(rippleFile, missingRipple)

for (const [target, files] of missingByPackage) {
  if (files.size === 0) continue
  console.log(`@southneuhof/loom-m3-${target}`)
  for (const [file, labels] of files) {
    console.log(`  ${file} (${[...labels].join(', ')})`)
  }
  process.exitCode = 1
}

if (!process.exitCode) {
  if (!values.manifest) checkComponentExports()
  console.log(`Loom M3 parity check passed for ${variantIds.size} variants.`)
}
