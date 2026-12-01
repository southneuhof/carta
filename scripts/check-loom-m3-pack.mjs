import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const directory = mkdtempSync(join(tmpdir(), 'loom-m3-pack-'))
const workspace = new URL('../', import.meta.url)
const pnpm = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm'

function pack(name, stylesheet) {
  const archive = `${name}.tgz`
  const tarball = join(directory, archive)
  execFileSync(pnpm, ['pack', '--out', tarball], {
    cwd: new URL(`packages/${name}/`, workspace),
    stdio: 'inherit',
  })
  const entries = execFileSync('tar', ['-tzf', tarball], { encoding: 'utf8' })
    .trim().split(/\r?\n/)
    .filter(path => !path.endsWith('/'))
    .map(path => path.replace(/^package\//, ''))

  for (const path of entries) {
    assert.match(path, /^(?:package\.json|LICENSE|NOTICE|README\.md|dist\/.+\.(?:js|d\.ts|css))$/, path)
    assert.doesNotMatch(path, /(?:^|\/)(?:__tests__|vitest[^/]*|tsconfig[^/]*)(?:\/|$)|\.(?:spec|test)\./, path)
  }
  const manifest = JSON.parse(execFileSync('tar', ['-xOzf', tarball, 'package/package.json'], { encoding: 'utf8' }))
  const exportPaths = Object.values(manifest.exports)
    .flatMap(entry => typeof entry === 'string' ? [entry] : [entry.types, entry.default])
    .filter(path => !path.includes('*'))
    .map(path => path.slice(2))
  for (const path of new Set(['LICENSE', 'NOTICE', 'README.md', stylesheet, ...exportPaths])) {
    assert(entries.includes(path), `${name} is missing ${path}`)
  }
  process.stdout.write(`${name}: ${entries.length} files\n`)
  return { manifest, dependency: `file:./${archive}` }
}

function run(command, args) {
  execFileSync(command, args, { cwd: directory, stdio: 'inherit' })
}

try {
  const core = pack('loom-m3-core', 'dist/styles/core.css')
  const web = pack('loom-m3-web', 'dist/styles.css')
  assert.equal(web.manifest.dependencies[core.manifest.name], core.manifest.version)
  writeFileSync(join(directory, 'package.json'), JSON.stringify({
    private: true,
    dependencies: {
      [core.manifest.name]: core.dependency,
      [web.manifest.name]: web.dependency,
    },
  }))
  writeFileSync(join(directory, 'pnpm-workspace.yaml'), `overrides:\n  '${core.manifest.name}': ${core.dependency}\n`)
  run(pnpm, ['install', '--ignore-scripts', '--prefer-offline'])

  writeFileSync(join(directory, 'plain.mjs'), `
import assert from 'node:assert/strict'
import { cn } from '@southneuhof/loom-m3-core'
import { check } from '@southneuhof/loom-m3-core/icons'
import { progress } from '@southneuhof/loom-m3-core/math/progress'
import { resolveSliderGeometry } from '@southneuhof/loom-m3-core/math/slider'
import { resolveSheetDefaults } from '@southneuhof/loom-m3-core/contracts'
import { normalizeTime } from '@southneuhof/loom-m3-core/time-picker'
import { addDays } from '@southneuhof/loom-m3-core/date-picker'
import { bindContextMenuHold } from '@southneuhof/loom-m3-core/dom/context-menu'
import { handleDatePickerChoiceKeydown } from '@southneuhof/loom-m3-core/dom/date-picker-keyboard'
import { bindOffscreenPause } from '@southneuhof/loom-m3-core/dom/offscreen-pause'
import { handleAccordionKeydown } from '@southneuhof/loom-m3-core/dom/accordion-keyboard'
import { clearSearchInput } from '@southneuhof/loom-m3-core/dom/search-bar'
import { isAllowedOutsideTarget } from '@southneuhof/loom-m3-core/dom/outside-guard'
import { materialShapePath } from '@southneuhof/loom-m3-core/shapes'
import { defineTimePicker } from '@southneuhof/loom-m3-web'
import { defineFabMenu } from '@southneuhof/loom-m3-web/fab-menu'

assert.equal(cn('p-2', 'p-4'), 'p-2 p-4')
assert.equal(progress(5, 20).percent, 25)
assert.match(check.path.d, /^m.+z$/i)
assert.deepEqual(resolveSliderGeometry({ min: 0, max: 20, values: [5, 15] }).thumbPercents, [25, 75])
assert.equal(resolveSheetDefaults('bottom').showDragHandle, true)
assert.equal(normalizeTime('08:30'), '08:30:00')
assert.equal(addDays('2024-02-28', 1), '2024-02-29')
bindContextMenuHold(new EventTarget(), () => 500, () => false)()
const documentless = { ownerDocument: { defaultView: null } }
bindOffscreenPause(documentless)()
const keydown = new Event('keydown', { cancelable: true })
handleDatePickerChoiceKeydown(keydown, documentless)
handleAccordionKeydown(keydown, documentless, { orientation: 'vertical' })
assert.equal(keydown.defaultPrevented, false)
assert.equal(clearSearchInput({ readOnly: true, value: 'Keep' }), false)
assert.equal(isAllowedOutsideTarget({
  nodeType: 1,
  closest(selector) { return selector === '[data-slot="menu-content"]' ? this : null },
}), true)
assert.match(materialShapePath('Circle'), /^M.+Z$/i)
assert.throws(() => import.meta.resolve('tailwind-merge'), { code: 'ERR_MODULE_NOT_FOUND' })
await assert.rejects(import('@southneuhof/loom-m3-core/tailwind'), { code: 'ERR_MODULE_NOT_FOUND' })

const elements = new Map()
globalThis.HTMLElement = class extends EventTarget {}
globalThis.customElements = {
  get: name => elements.get(name),
  define(name, element) { elements.set(name, element) },
}
defineTimePicker()
defineFabMenu()
const TimePicker = elements.get('loom-time-picker')
const FabMenu = elements.get('loom-fab-menu')
new TimePicker().reset()
assert.equal(new FabMenu().open, false)
`)
  run(process.execPath, ['plain.mjs'])

  const tailwind = core.manifest.peerDependencies['tailwind-merge']
  run(pnpm, ['add', '--ignore-scripts', '--prefer-offline', `tailwind-merge@${tailwind}`])
  writeFileSync(join(directory, 'tailwind.mjs'), `
import assert from 'node:assert/strict'
import { cn, twCn } from '@southneuhof/loom-m3-core/tailwind'

assert.equal(cn('p-2', ['p-4']), 'p-4')
assert.equal(twCn('text-sm', 'text-lg'), 'text-lg')
`)
  run(process.execPath, ['tailwind.mjs'])
  process.stdout.write(`Packed ESM imports passed on Node ${process.version}.\n`)
} finally {
  rmSync(directory, { recursive: true, force: true })
}
