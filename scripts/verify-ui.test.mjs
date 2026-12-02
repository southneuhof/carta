import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { once } from 'node:events'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { promisify } from 'node:util'
import { isExpectedAnonymousMeConsoleError, readConfig } from './verify-ui.mjs'

const exec = promisify(execFile)

test('captures desktop by default and accepts an explicit mobile viewport', () => {
  const args = ['--routes', 'login=/auth/login']
  const config = readConfig(args)
  assert.deepEqual(config.routes[0].viewports, ['desktop'])
  assert.deepEqual(config.viewportSizes.desktop, { width: 1440, height: 900 })
  assert.deepEqual(readConfig([...args, '--viewports', 'mobile']).routes[0].viewports, ['mobile'])
})

test('filters the browser error for anonymous /me HTTP 401 only', () => {
  const error = 'Failed to load resource: the server responded with a status of 401 (Unauthorized)'
  assert.ok(isExpectedAnonymousMeConsoleError(error, 'http://localhost/me', true))
  assert.ok(!isExpectedAnonymousMeConsoleError(error, 'http://localhost/me', false))
  assert.ok(!isExpectedAnonymousMeConsoleError(error, 'http://localhost/users', true))
  assert.ok(!isExpectedAnonymousMeConsoleError('Application error 401', 'http://localhost/me', true))
})

async function listen(server, port = 0) {
  server.listen(port, '127.0.0.1')
  await once(server, 'listening')
  return server.address().port
}

test('reuses the healthy API and releases the owned web port after an unhandled rejection', async (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'verify-ui-'))
  const put = (name, contents) => {
    const path = join(cwd, name)
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, contents)
  }
  const api = createServer((_, response) => response.end('existing API'))
  const probe = createServer()
  t.after(() => { api.close(); probe.close(); rmSync(cwd, { recursive: true, force: true }) })
  const apiPort = await listen(api)
  const webPort = await listen(probe)
  await new Promise((done) => probe.close(done))
  mkdirSync(join(cwd, 'scripts'))
  mkdirSync(join(cwd, 'packages/loom-m3-core/dist'), { recursive: true })
  for (const script of ['verify-ui.mjs', 'verify-ui-servers.mjs']) {
    copyFileSync(new URL(script, import.meta.url), join(cwd, 'scripts', script))
  }
  put('apps/web/node_modules/@playwright/test/index.js', 'exports.chromium = { launch: async () => ({ on() {}, close() {} }) }')
  put('apps/web/node_modules/vite/bin/vite.js', `
    const { createServer } = require('node:http')
    createServer((_, res) => res.end('owned web')).listen(Number(process.env.WEB_PORT), '127.0.0.1')
    setTimeout(() => process.exit(), 5000)
  `)
  put('workflow.mjs', `
    export default async ({ webUrl, apiUrl }) => {
      if (await (await fetch(webUrl)).text() !== 'owned web') throw new Error('Wrong web server.')
      if (await (await fetch(apiUrl)).text() !== 'existing API') throw new Error('Wrong API server.')
      void Promise.reject(new Error('Unhandled workflow failure'))
      await new Promise(() => {})
    }
  `)
  const webUrl = `http://127.0.0.1:${webPort}`
  const apiUrl = `http://127.0.0.1:${apiPort}`
  await assert.rejects(exec(process.execPath, [
    'scripts/verify-ui.mjs', '--start-servers', '--web-url', webUrl, '--api-url', apiUrl,
    '--script', 'workflow.mjs', '--out', 'out',
  ], { cwd, timeout: 4000 }), { code: 1 })
  const report = JSON.parse(readFileSync(join(cwd, 'out/report.json'), 'utf8'))
  assert.deepEqual(report.errors, ['Unhandled workflow failure'])
  await listen(probe, webPort)
  assert.equal(await (await fetch(apiUrl)).text(), 'existing API')
})
