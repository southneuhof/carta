import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { assembleVercelOutput } from './build-vercel.mjs'

function writeFixture(root, relativePath, content) {
  const filePath = join(root, relativePath)
  mkdirSync(dirname(filePath), { recursive: true })
  writeFileSync(filePath, content)
}

test('assembleVercelOutput writes Build Output API v3 layout and excludes precompressed assets', (t) => {
  const workspaceRoot = mkdtempSync(join(tmpdir(), 'carta-vercel-'))
  t.after(() => rmSync(workspaceRoot, { recursive: true, force: true }))

  writeFixture(workspaceRoot, 'apps/web/dist/index.html', '<!doctype html><html></html>')
  writeFixture(workspaceRoot, 'apps/web/dist/assets/app.js', 'console.log("ok")')
  writeFixture(workspaceRoot, 'apps/web/dist/assets/app.js.gz', 'gz-bytes')
  writeFixture(workspaceRoot, 'apps/web/dist/assets/app.js.br', 'br-bytes')
  writeFixture(workspaceRoot, 'apps/api/dist/vercel.mjs', 'export default () => {}')

  const outputDir = join(workspaceRoot, '.vercel', 'output')
  writeFixture(workspaceRoot, '.vercel/output/stale.txt', 'old')

  assembleVercelOutput({ workspaceRoot, outputDir })

  assert.equal(existsSync(join(outputDir, 'stale.txt')), false)
  assert.equal(existsSync(join(outputDir, 'static/index.html')), true)
  assert.equal(existsSync(join(outputDir, 'static/assets/app.js')), true)
  assert.equal(existsSync(join(outputDir, 'static/assets/app.js.gz')), false)
  assert.equal(existsSync(join(outputDir, 'static/assets/app.js.br')), false)
  assert.equal(readFileSync(join(outputDir, 'functions/_api.func/vercel.mjs'), 'utf8'), 'export default () => {}')

  const vcConfig = JSON.parse(readFileSync(join(outputDir, 'functions/_api.func/.vc-config.json'), 'utf8'))
  assert.deepEqual(vcConfig, {
    runtime: 'nodejs24.x',
    handler: 'vercel.mjs',
    launcherType: 'Nodejs',
    shouldAddHelpers: false,
    supportsResponseStreaming: true,
  })

  const config = JSON.parse(readFileSync(join(outputDir, 'config.json'), 'utf8'))
  assert.deepEqual(config, {
    version: 3,
    routes: [
      { src: '^/_api(?:/(.*))?$', dest: '/_api?__carta_path=$1' },
      { handle: 'filesystem' },
      { src: '^/(.*)$', dest: '/index.html' },
    ],
  })
})

test('assembleVercelOutput rejects missing build artifacts', (t) => {
  const workspaceRoot = mkdtempSync(join(tmpdir(), 'carta-vercel-missing-'))
  t.after(() => rmSync(workspaceRoot, { recursive: true, force: true }))

  const outputDir = join(workspaceRoot, '.vercel', 'output')
  assert.throws(() => assembleVercelOutput({ workspaceRoot, outputDir }), /Missing web build directory/)

  writeFixture(workspaceRoot, 'apps/web/dist/index.html', '<html></html>')
  assert.throws(() => assembleVercelOutput({ workspaceRoot, outputDir }), /Missing API Vercel bundle/)
})
