import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'

const script = join(import.meta.dirname, 'check-loom-m3-parity.mjs')
const rippleFile = 'packages/loom-m3-core/src/dom/ripple.ts'
const astroFile = 'packages/loom-m3-astro/components/Button.astro'
const astroMarkup = '<button data-slot="button" aria-pressed="false"><slot /></button>'

function createFixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'loom-m3-parity-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))

  const coreFile = 'packages/loom-m3-core/src/styles/button.css'
  const vueFile = 'packages/loom-m3-vue/src/components/button/Button.vue'
  const manifest = join(root, 'fixture.json')
  const files = {
    [rippleFile]: "export const rippleHosts = {\n  'button': ['button', 'self', 'bounded'],\n  'chip': ['chip', 'self', 'bounded'],\n}",
    [coreFile]: '[data-slot="button"][aria-pressed="true"] { color: red; }',
    [vueFile]: "<script setup>const selected = defineModel<boolean>('selected')</script>",
    [astroFile]: `${astroMarkup}\n<script>import './button-toggle'</script>`,
  }
  for (const [file, source] of Object.entries(files)) {
    const path = join(root, file)
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, source)
  }
  writeFileSync(manifest, JSON.stringify([{
    id: 'button',
    family: 'button',
    ripple: true,
    variants: [{
      id: 'toggle',
      core: { file: coreFile, match: '\\[data-slot="button"\\]\\[aria-pressed="true"\\]' },
      vue: { file: vueFile, match: "defineModel<boolean>\\('selected'" },
      astro: [
        { file: astroFile, match: 'aria-pressed="false"' },
        { file: astroFile, match: "<script>\\s*import './button-toggle'" },
      ],
    }],
  }]))

  return {
    astroPath: join(root, astroFile),
    ripplePath: join(root, rippleFile),
    run: () => spawnSync(process.execPath, [script, '--root', root, '--manifest', manifest], { encoding: 'utf8' }),
  }
}

test('the parity check accepts a complete fixture', (t) => {
  const fixture = createFixture(t)
  const result = fixture.run()
  assert.equal(result.status, 0, result.stderr || result.stdout)
})

test('the parity check names a removed Astro component', (t) => {
  const fixture = createFixture(t)
  rmSync(fixture.astroPath)

  const result = fixture.run()
  assert.equal(result.status, 1, result.stderr)
  assert.equal(result.stdout, `@southneuhof/loom-m3-astro\n  ${astroFile} (button:toggle)\n`)
})

test('the parity check requires every proof on an existing Astro component', (t) => {
  const fixture = createFixture(t)
  writeFileSync(fixture.astroPath, astroMarkup)

  const result = fixture.run()
  assert.equal(result.status, 1, result.stderr)
  assert.equal(result.stdout, `@southneuhof/loom-m3-astro\n  ${astroFile} (button:toggle)\n`)
})

test('the parity check requires a host for each ripple family', (t) => {
  const fixture = createFixture(t)
  writeFileSync(fixture.ripplePath, "export const rippleHosts = {\n  'chip': ['chip', 'self', 'bounded'],\n}")

  const result = fixture.run()
  assert.equal(result.status, 1, result.stderr)
  assert.equal(result.stdout, `@southneuhof/loom-m3-core\n  ${rippleFile} (button:ripple)\n`)
})
