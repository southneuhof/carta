import assert from 'node:assert/strict'
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join, relative } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { behaviors } from './loom-m3-parity/behaviors.mjs'
import { fixtures, slot } from './loom-m3-parity/fixtures.mjs'

const root = join(import.meta.dirname, '..')
const fixtureRoot = join(import.meta.dirname, 'loom-m3-parity')
const { values } = parseArgs({
  options: {
    target: { type: 'string', default: 'both' },
    'strict-react-sdk': { type: 'boolean' },
  },
})
const target = values.target
assert.ok(['vue', 'react', 'both'].includes(target), '--target must be vue, react, or both')
const workbench = suffix => createRequire(join(root, 'apps', `loom-m3${suffix}-workbench/package.json`))
const reactRequire = workbench('-react')
const vueRequire = workbench('')
const load = (require, id) => import(pathToFileURL(require.resolve(id)).href)
const { build, preview } = await load(reactRequire, 'vite')
const { chromium } = reactRequire('playwright')
const sdkPackages = ['@ui-sdk/web', '@southneuhof/loom-m3-web']
const targets = target === 'vue' ? ['vue'] : ['vue', 'react']
const themes = ['light', 'dark']
const attributes = [
  'data-slot', 'data-variant', 'data-size', 'data-shape', 'role', 'aria-disabled', 'aria-invalid',
  'aria-pressed', 'aria-checked', 'aria-expanded', 'data-selected', 'data-disabled', 'data-expanded',
]
const pixelProperties = ['height', 'borderTopLeftRadius', 'fontSize', 'paddingInlineStart', 'paddingInlineEnd']
const colorProperties = ['backgroundColor', 'color']

async function scanReactSdk() {
  const dir = join(root, 'packages/loom-m3-react')
  const ts = reactRequire('typescript')
  const packages = new Set()
  const findings = []
  function record(file, value) {
    findings.push(`${relative(root, file)} uses ${value}`)
  }
  function dependency(value) {
    const name = sdkPackages.find(name => value === name || value.startsWith(name + '/'))
    if (name) packages.add(name)
    return name
  }

  const manifest = join(dir, 'package.json')
  const json = await readFile(manifest, 'utf8')
  const entries = [...new Set([...json.matchAll(/"([^"]+)"/g)].map(([, value]) => dependency(value)).filter(Boolean))]
  for (const name of entries) record(manifest, name)
  const src = join(dir, 'src')
  const files = (await readdir(src, { recursive: true, withFileTypes: true }))
    .filter(file => file.isFile() && /\.[cm]?[jt]sx?$/.test(file.name))
    .map(file => join(file.parentPath, file.name)).sort()
  for (const file of files) {
    const ast = ts.createSourceFile(file, await readFile(file, 'utf8'), ts.ScriptTarget.Latest)
    const uses = new Set()
    function visit(node) {
      if (ts.isStringLiteralLike(node)) {
        const name = dependency(node.text)
        if (name) uses.add(name)
      }
      if (ts.isIdentifier(node) && node.text === 'useWebValue') uses.add(node.text)
      ts.forEachChild(node, visit)
    }
    visit(ast)
    for (const use of [...uses].sort()) record(file, use)
  }
  return { legacyStyles: packages.has('@ui-sdk/web'), findings }
}

async function sourceAliases() {
  const result = []
  for (const name of ['core', 'web']) {
    const dir = join(root, 'packages', `loom-m3-${name}`)
    const manifest = JSON.parse(await readFile(join(dir, 'package.json'), 'utf8'))
    for (const [subpath, entry] of Object.entries(manifest.exports)) {
      const id = manifest.name + subpath.slice(1)
      const file = (typeof entry === 'string' ? entry : entry.default)
        .replace('./dist/', 'src/').replace(/\.js$/, '.ts')
      const pattern = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace('\\*', '(.+)')
      result.push({ find: new RegExp(`^${pattern}$`), replacement: join(dir, file.replace('*', '$1')) })
    }
  }
  return result
}

async function serve(adapter, workspace, legacyStyles) {
  const vue = adapter === 'vue'
  const require = vue ? vueRequire : reactRequire
  const scoped = `@southneuhof/loom-m3-${adapter}`
  const aliases = await sourceAliases()
  aliases.push({ find: scoped, replacement: require.resolve(scoped) })
  if (vue) {
    aliases.push({ find: 'vue', replacement: join(require.resolve('vue/package.json'), '../dist/vue.runtime.esm-bundler.js') })
  } else {
    aliases.push({ find: /^react$/, replacement: require.resolve('react') })
    aliases.push({ find: 'react-dom/client', replacement: require.resolve('react-dom/client') })
  }
  const config = {
    configFile: false,
    root: fixtureRoot,
    logLevel: 'error',
    plugins: [
      {
        name: 'loom-m3-parity-fixture',
        resolveId(id) {
          if (id === '/entry.mjs') return join(fixtureRoot, `${adapter}.mjs`)
          if (id === 'virtual:legacy-react-styles') return '\0' + id
        },
        load(id) {
          if (id === '\0virtual:legacy-react-styles') {
            return legacyStyles ? "import '@southneuhof/loom-m3-web/styles.css'" : 'export {}'
          }
        },
      },
      ...(vue ? [(await load(require, '@vitejs/plugin-vue')).default()] : []),
    ],
    resolve: { alias: aliases },
    build: { outDir: join(workspace, adapter), emptyOutDir: true },
    preview: { host: '127.0.0.1', port: 0 },
  }
  await build(config)
  const server = await preview(config)
  return { url: `http://127.0.0.1:${server.httpServer.address().port}/`, close: () => new Promise((resolve, reject) => {
    server.httpServer.close(error => error ? reject(error) : resolve())
  }) }
}

async function mount(page, theme, fixture) {
  await page.mouse.move(0, 0)
  await page.evaluate(() => scrollTo(0, 0))
  const revision = await page.evaluate(({ theme, fixture }) => window.showFixtures(fixture, theme), { theme, fixture })
  await page.locator(`main[data-revision="${revision}"]`).waitFor()
  await page.waitForFunction(() => [...document.querySelectorAll('main *')].every(node =>
    !/^(ui|loom)-/.test(node.localName) || customElements.get(node.localName)), undefined, { timeout: 1800 })
}

async function activate(page, { trigger, action }) {
  const opener = typeof trigger === 'string'
    ? page.locator(slot(trigger)).filter({ visible: true })
    : page.getByRole('button', { name: trigger.button, exact: true })
  if (action === 'hover') await opener.hover()
  else if (action === 'right') await opener.click({ button: 'right' })
  else if (action === 'fill') await opener.fill('Ber')
  else await opener.press('Enter')
}

async function capture(page, queries) {
  return page.evaluate(async ({ queries, attributes, pixels, colors }) => {
    await document.fonts.ready
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
    const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
    function visible(node) {
      return node.checkVisibility({ visibilityProperty: true }) ||
        (getComputedStyle(node).display === 'contents' && [...node.children].some(visible))
    }
    function rgba(color) {
      context.clearRect(0, 0, 1, 1)
      context.fillStyle = color
      context.fillRect(0, 0, 1, 1)
      return Array.from(context.getImageData(0, 0, 1, 1).data).join(',')
    }
    return Object.fromEntries(queries.map(([key, selector]) => [key,
      [...document.querySelectorAll(selector)].filter(visible).map(element => {
        const style = getComputedStyle(element)
        return Object.fromEntries([
          ...attributes.map(name => [name, element.getAttribute(name)]),
          ...pixels.map(name => [name, style[name]]),
          ...colors.map(name => [name, rgba(style[name])]),
          ...(element.dataset.slot === 'badge' ? [['text', element.textContent.trim()]] : []),
        ])
      }),
    ]))
  }, { queries, attributes, pixels: pixelProperties, colors: colorProperties })
}

async function snapshots(page, theme, check) {
  await mount(page, theme)
  const sections = Object.entries(fixtures)
  const closed = sections.flatMap(([id, { parts }]) => parts.map(part =>
    [`${id}/${part}`, `[data-fixture="${id}"] ${slot(part)}`]))
  const samples = await capture(page, closed)
  for (const [id, { open }] of sections) {
    if (!open) continue
    await check(`${theme} ${id} opens for capture`, async () => {
      await mount(page, theme, id)
      await activate(page, open)
      await page.locator(slot(open.parts[0])).filter({ visible: true }).first().waitFor()
    })
    Object.assign(samples, await capture(page, open.parts.map(part => [`${id}/open/${part}`, slot(part)])))
  }
  return samples
}

function equivalent(key, vue, react) {
  if (vue === react) return true
  if (!pixelProperties.includes(key)) return false
  const px = /^-?(?:\d+(?:\.\d+)?|\.\d+)px$/
  return px.test(vue) && px.test(react) && Math.abs(parseFloat(vue) - parseFloat(react)) <= 1
}

function compare(reference, actual) {
  const discrepancies = new Map()
  function report(theme, key, vue, react) {
    const detail = `${key} Vue=${JSON.stringify(vue)} React=${JSON.stringify(react)}`
    if (!discrepancies.has(detail)) discrepancies.set(detail, [])
    discrepancies.get(detail).push(theme)
  }
  for (const theme of themes) {
    for (const [part, expected] of Object.entries(reference[theme])) {
      const observed = actual[theme][part] ?? []
      if (expected.length !== observed.length) report(theme, `${part} count`, expected.length, observed.length)
      for (let i = 0; i < Math.min(expected.length, observed.length); i++) {
        for (const [key, value] of Object.entries(expected[i])) {
          if (!equivalent(key, value, observed[i][key])) {
            const position = Math.max(expected.length, observed.length) > 1 ? `[${i + 1}]` : ''
            report(theme, `${part}${position} ${key}`, value, observed[i][key])
          }
        }
      }
    }
  }
  return [...discrepancies].map(([detail, modes]) => `${modes.join('+')} ${detail}`)
}

function message(error) {
  const [summary, log] = error.message.replace(/\x1b\[[0-9;]*m/g, '').split('\nCall log:')
  const locator = log?.split('\n').find(line => line.includes('waiting for'))?.trim().slice(2)
  return [summary.trim(), locator].filter(Boolean).join(' · ')
}

async function verify(browser, adapter, url) {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 1000 }, reducedMotion: 'reduce', locale: 'en-US', timezoneId: 'UTC',
  })
  page.setDefaultTimeout(1800)
  const errors = []
  page.on('pageerror', error => errors.push(message(error).replaceAll(url, '/')))
  page.on('response', response => {
    if (response.status() >= 400) errors.push(`${response.status()} ${new URL(response.url()).pathname}`)
  })
  const counters = { pass: 0, fail: 0 }
  async function check(label, run) {
    try {
      await run()
      counters.pass++
    } catch (error) {
      counters.fail++
      console.log(`FAIL ${adapter} ${label} — ${message(error)}`)
    }
  }
  try {
    assert.equal((await page.goto(url)).status(), 200)
    await page.waitForFunction(() => typeof window.showFixtures === 'function')
    const samples = {}
    for (const theme of themes) {
      samples[theme] = await snapshots(page, theme, check)
      if (adapter === 'vue') {
        for (const [part, rows] of Object.entries(samples[theme])) {
          await check(`${theme} ${part}`, () => {
            assert.equal(rows.length > 0, part !== 'badge-0/badge', 'Unexpected visible part count')
          })
        }
      }
    }
    if (adapter === 'vue') {
      await check('filled Button uses distinct light and dark colors', () => {
        const filled = 'button-filled/button'
        assert.notEqual(samples.light[filled][0]?.backgroundColor, samples.dark[filled][0]?.backgroundColor)
      })
    }
    const exports = await page.evaluate(() => window.componentExports)
    await check('public component export count', () => assert.equal(exports.length, 121))
    const scenarios = target === 'react' && adapter === 'vue' ? [] : behaviors
    for (const [fixture, label, run] of scenarios) {
      await check(label, async () => {
        await mount(page, 'light', fixture)
        await run(page)
      })
    }
    await check('browser runtime', () => assert.deepEqual([...new Set(errors)], []))
    console.log(`${adapter} checks — ${counters.pass} passed, ${counters.fail} failed. ${exports.length} component exports.`)
    if (counters.fail) process.exitCode = 1
    return { samples, exports }
  } finally {
    await page.close()
  }
}

const sdk = target !== 'vue' || values['strict-react-sdk'] ? await scanReactSdk() : undefined
if (values['strict-react-sdk']) {
  console.log(`Strict React SDK gate — ${sdk.findings.length} findings.`)
  for (const finding of sdk.findings) console.log(`FAIL ${finding}`)
  if (sdk.findings.length) process.exitCode = 1
}

const workspace = await mkdtemp(join(tmpdir(), 'loom-m3-parity-'))
try {
  const browser = await chromium.launch()
  try {
    const results = {}
    for (const adapter of targets) {
      const server = await serve(adapter, workspace, sdk?.legacyStyles)
      try {
        results[adapter] = await verify(browser, adapter, server.url)
      } finally {
        await server.close()
      }
    }
    if (results.react) {
      const missing = results.vue.exports.filter(name => !results.react.exports.includes(name))
      const extra = results.react.exports.filter(name => !results.vue.exports.includes(name))
      console.log(`React export parity — ${missing.length} missing, ${extra.length} extra.`)
      for (const name of missing) console.log(`FAIL missing React export ${name}`)
      for (const name of extra) console.log(`FAIL extra React export ${name}`)
      const differences = compare(results.vue.samples, results.react.samples)
      console.log(`React DOM and computed style parity — ${differences.length} differences.`)
      for (const difference of differences) console.log(`FAIL ${difference}`)
      if (missing.length || extra.length || differences.length) process.exitCode = 1
    }
  } finally {
    await browser.close()
  }
} finally {
  await rm(workspace, { recursive: true, force: true })
}
