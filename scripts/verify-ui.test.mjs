import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { once } from 'node:events'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { isExpectedAnonymousMeConsoleError, readConfig } from './verify-ui.mjs'

const exec = promisify(execFile)
const cli = fileURLToPath(new URL('./verify-ui.mjs', import.meta.url))
const listen = async (server, port = 0) => { server.listen(port, '127.0.0.1'); await once(server, 'listening'); return server.address().port }

async function runUi(t, config, serve) {
  const cwd = mkdtempSync(join(tmpdir(), 'verify-ui-'))
  const server = createServer(serve)
  t.after(() => { server.close(); rmSync(cwd, { recursive: true, force: true }) })
  const webUrl = `http://127.0.0.1:${await listen(server)}`
  const configPath = join(cwd, 'config.json')
  writeFileSync(configPath, JSON.stringify({ webUrl, apiUrl: webUrl, outDir: 'out', ...config }))
  const run = async (...args) => {
    const { stdout } = await exec(process.execPath, [cli, '--config', configPath, ...args], { timeout: 20_000 })
      .catch((e) => { if (e.code !== 1 || !e.stdout) throw e; return e })
    const summary = JSON.parse(stdout)
    if (summary.errors.some((e) => e.includes("Executable doesn't exist at"))) { t.skip('Playwright Chromium is not installed.'); return }
    return summary
  }
  return { cwd, webUrl, run }
}

test('parses route config defaults, themes, click selectors, skip-captures validation, and anonymous /me 401 filter', (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'verify-ui-config-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  const def = readConfig(['--routes', 'login=/auth/login'])
  assert.deepEqual([def.routes[0].viewports, def.routes[0].themes, def.viewportSizes.desktop], [['desktop'], ['light'], { width: 1440, height: 900 }])
  assert.deepEqual(readConfig(['--routes', 'login=/auth/login', '--viewports', 'mobile']).routes[0].viewports, ['mobile'])
  writeFileSync(join(cwd, 'config.json'), JSON.stringify({ routes: [{ name: 'single', path: '/', themes: 'dark', click: '#open' }, { name: 'multiple', path: '/', themes: ['light', 'dark'], click: ['#open', '#details'] }] }))
  const { routes } = readConfig(['--config', 'config.json', '--routes', 'single=/,multiple=/'], cwd)
  assert.deepEqual(routes.map((r) => [r.themes, r.click]), [[['dark'], ['#open']], [['light', 'dark'], ['#open', '#details']]])
  assert.throws(() => readConfig(['--config', 'config.json', '--skip-captures'], cwd), { message: 'Use --skip-captures only with a workflow script.' })
  const skipped = readConfig(['--config', 'config.json', '--skip-captures', '--script', 'workflow.mjs'], cwd)
  assert.deepEqual([skipped.skipCaptures, skipped.script], [true, join(cwd, 'workflow.mjs')])
  const err = 'Failed to load resource: the server responded with a status of 401 (Unauthorized)'
  assert.deepEqual([
    isExpectedAnonymousMeConsoleError(err, 'http://localhost/me', true),
    isExpectedAnonymousMeConsoleError(err, 'http://localhost/me', false),
    isExpectedAnonymousMeConsoleError(err, 'http://localhost/users', true),
    isExpectedAnonymousMeConsoleError('Application error 401', 'http://localhost/me', true),
  ], [true, false, false, false])
})

test('reports fatal errors during navigation and locator waits within five seconds', async (t) => {
  const { webUrl, run } = await runUi(t, { timeout: 10_000, routes: [{ name: 'load', path: '/load', waitFor: 'Ready' }, { name: 'mount', path: '/mount', waitFor: 'Ready' }] }, (req, res) => {
    res.setHeader('Content-Type', 'text/html')
    if (req.url === '/load') res.end('<script src="/broken.js"></script>')
    else if (req.url === '/broken.js') res.writeHead(500).end()
    else if (req.url === '/mount') res.end('<script>setTimeout(() => { throw new Error("Mount failed") }, 700)</script>')
    else res.end('Ready')
  })
  const start = performance.now()
  const summary = await run()
  if (!summary) return
  assert.ok(performance.now() - start < 5_000)
  assert.equal(summary.failures, 2)
  assert.ok(summary.failedCaptures[0].error.includes(`HTTP 500: ${webUrl}/broken.js`))
  assert.equal(summary.failedCaptures[1].error, 'pageerror: Mount failed')
})

test('reports HTTP 4xx diagnostics for failed captures and workflows, and captures contact sheet + broken images', async (t) => {
  const broken = 'data:image/png;base64,AAAA'
  const { cwd, webUrl, run } = await runUi(t, { script: 'workflow.mjs', routes: [
    { name: 'interactive', path: '/interactive', selector: '#open', click: ['#open', '#load'] },
    { name: 'ready', path: '/ready', waitFor: 'Ready' }, { name: 'forbidden', path: '/forbidden', waitFor: 'Never' }, { name: 'broken', path: '/broken' },
  ] }, (req, res) => {
    if (req.url === '/changed') return void setTimeout(() => res.end('Loaded'), 250)
    if (req.url === '/capture-error') return void res.writeHead(403).end()
    if (req.url === '/api/auth/sign-in') return void res.writeHead(404).end()
    if (req.url === '/me') return void res.writeHead(401).end()
    res.setHeader('Content-Type', 'text/html')
    if (req.url === '/interactive') res.end('<style>body{margin:0}</style><button id="open" onclick="document.querySelector(\'#load\').hidden=false">Open</button><button id="load" hidden onclick="fetch(\'/changed\').then(()=>document.body.style.minHeight=\'1050px\')">Load</button>')
    else if (req.url === '/forbidden') res.end('<p>Loading</p><script>fetch("/capture-error")</script>')
    else if (req.url === '/broken') res.end(`<img src="${broken}"><img src="${broken}" width="0" height="0">`)
    else res.end(`<p>Ready</p><img src="${broken}" hidden>`)
  })
  writeFileSync(join(cwd, 'workflow.mjs'), `export default async ({ browser, webUrl }) => { const p = await browser.newPage(); await p.goto(webUrl); await p.evaluate(() => Promise.all([fetch('/me'), fetch('/api/auth/sign-in')]).then(() => {})) }`)
  const passing = await run('--routes', 'ready=/ready')
  if (!passing) return
  assert.deepEqual([passing.ok, passing.workflow, passing.browserErrors], [true, true, undefined])
  writeFileSync(join(cwd, 'fail.mjs'), `import wf from './workflow.mjs'; export default async (o) => { await wf(o); throw new Error('Workflow failed') }`)
  const failing = await run('--script', join(cwd, 'fail.mjs'))
  assert.deepEqual([failing.errors, failing.workflow, failing.contactSheet, failing.failures], [['Workflow failed'], false, join(cwd, 'out/contact-sheet.png'), 2])
  assert.ok(failing.browserErrors.includes(`HTTP 404: ${webUrl}/api/auth/sign-in`))
  assert.ok(failing.failedCaptures.some((c) => c.route === 'forbidden' && c.error.includes(`HTTP 403: ${webUrl}/capture-error`)))
  assert.ok(failing.failedCaptures.some((c) => c.route === 'broken' && c.error === `Broken images: ${broken}`))
  const png = readFileSync(join(cwd, 'out/interactive-desktop-light.png'))
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1440, 1050])
})

test('runs workflow with reduced motion, skips captures, and reports closed-page workflow errors', async (t) => {
  const requests = []
  const { cwd, run } = await runUi(t, { routes: [{ name: 'capture', path: '/capture' }] }, (req, res) => { requests.push(req.url); res.end('Ready') })
  writeFileSync(join(cwd, 'pass.mjs'), `import assert from 'node:assert/strict'; export default async ({ newContext }) => { const p = await (await newContext()).newPage(); await p.goto('/workflow'); assert.equal(await p.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches), true) }`)
  const passed = await run('--skip-captures', '--script', join(cwd, 'pass.mjs'))
  if (!passed) return
  assert.deepEqual([passed.errors, passed.workflow, passed.captures, requests.includes('/capture'), readdirSync(join(cwd, 'out'))], [[], true, 0, false, ['report.json']])
  writeFileSync(join(cwd, 'err.mjs'), `export default async ({ browser, newContext }) => { const c = await newContext(); const p1 = await c.newPage(); await p1.setContent('<script>throw new Error("Form mount failed")</script>'); await c.close(); const p2 = await browser.newPage(); await p2.setContent('<script>console.error("Form render failed")</script>'); await p2.close(); throw new Error('Workflow failed') }`)
  const failed = await run('--skip-captures', '--script', join(cwd, 'err.mjs'))
  assert.deepEqual([failed.ok, failed.workflow, failed.errors, failed.browserErrors], [false, false, ['Workflow failed'], ['pageerror: Form mount failed', 'console.error: Form render failed']])
})

test('reuses the healthy API and releases the owned web port after an unhandled rejection', async (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'verify-ui-'))
  const put = (n, c) => { const p = join(cwd, n); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, c) }
  const [api, probe] = [createServer((_, r) => r.end('existing API')), createServer()]
  t.after(() => { api.close(); probe.close(); rmSync(cwd, { recursive: true, force: true }) })
  const [apiPort, webPort] = [await listen(api), await listen(probe)]
  await new Promise((done) => probe.close(done))
  mkdirSync(join(cwd, 'scripts'))
  copyFileSync(cli, join(cwd, 'scripts/verify-ui.mjs'))
  put('apps/web/node_modules/@playwright/test/index.js', 'exports.chromium = { launch: async () => ({ on() {}, close() {} }) }')
  put('apps/web/node_modules/vite/bin/vite.js', `const { createServer } = require('node:http'); createServer((_, r) => r.end('owned web')).listen(Number(process.env.WEB_PORT), '127.0.0.1'); setTimeout(() => process.exit(), 5000)`)
  put('workflow.mjs', `export default async ({ webUrl, apiUrl }) => { if (await (await fetch(webUrl)).text() !== 'owned web') throw new Error('Wrong web'); if (await (await fetch(apiUrl)).text() !== 'existing API') throw new Error('Wrong API'); void Promise.reject(new Error('Unhandled workflow failure')); await new Promise(() => {}) }`)
  await assert.rejects(exec(process.execPath, ['scripts/verify-ui.mjs', '--start-servers', '--web-url', `http://127.0.0.1:${webPort}`, '--api-url', `http://127.0.0.1:${apiPort}`, '--script', 'workflow.mjs', '--out', 'out'], { cwd, timeout: 4000 }), { code: 1 })
  assert.deepEqual(JSON.parse(readFileSync(join(cwd, 'out/report.json'), 'utf8')).errors, ['Unhandled workflow failure'])
  await listen(probe, webPort)
  assert.equal(await (await fetch(`http://127.0.0.1:${apiPort}`)).text(), 'existing API')
})
