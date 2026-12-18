import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { assembleCloudflareOutput } from './build-cloudflare.mjs'

function writeFixture(root, relativePath, content) {
  const filePath = join(root, relativePath)
  mkdirSync(dirname(filePath), { recursive: true })
  writeFileSync(filePath, content)
}

test('assembleCloudflareOutput writes static assets without precompressed files and single-file worker bundle', (t) => {
  const workspaceRoot = mkdtempSync(join(tmpdir(), 'carta-cloudflare-'))
  t.after(() => rmSync(workspaceRoot, { recursive: true, force: true }))

  writeFixture(workspaceRoot, 'apps/web/dist/index.html', '<!doctype html><html></html>')
  writeFixture(workspaceRoot, 'apps/web/dist/assets/app.js', 'console.log("ok")')
  writeFixture(workspaceRoot, 'apps/web/dist/assets/app.js.gz', 'gz-bytes')
  writeFixture(workspaceRoot, 'apps/web/dist/assets/app.js.br', 'br-bytes')
  writeFixture(workspaceRoot, 'apps/api/dist/cloudflare.mjs', 'export default { fetch() {} }')

  const outputDir = join(workspaceRoot, '.cloudflare', 'output')
  writeFixture(workspaceRoot, '.cloudflare/output/stale.txt', 'old')

  const result = assembleCloudflareOutput({ workspaceRoot, outputDir })

  assert.equal(result.outputDir, outputDir)
  assert.equal(existsSync(join(outputDir, 'stale.txt')), false)
  assert.equal(existsSync(join(outputDir, 'static/index.html')), true)
  assert.equal(existsSync(join(outputDir, 'static/assets/app.js')), true)
  assert.equal(existsSync(join(outputDir, 'static/assets/app.js.gz')), false)
  assert.equal(existsSync(join(outputDir, 'static/assets/app.js.br')), false)
  assert.equal(readFileSync(join(outputDir, 'worker/cloudflare.mjs'), 'utf8'), 'export default { fetch() {} }')
})

test('assembleCloudflareOutput rejects missing build artifacts and invalid apiBasePath values', (t) => {
  const workspaceRoot = mkdtempSync(join(tmpdir(), 'carta-cloudflare-missing-'))
  t.after(() => rmSync(workspaceRoot, { recursive: true, force: true }))

  const outputDir = join(workspaceRoot, '.cloudflare', 'output')
  assert.throws(() => assembleCloudflareOutput({ workspaceRoot, outputDir }), /Missing web build directory/)

  writeFixture(workspaceRoot, 'apps/web/dist/index.html', '<html></html>')
  assert.throws(() => assembleCloudflareOutput({ workspaceRoot, outputDir }), /Missing API Cloudflare bundle/)

  writeFixture(workspaceRoot, 'apps/api/dist/cloudflare.mjs', 'export default { fetch() {} }')
  for (const invalid of ['/', '/_api/', 'api', '/_api?x=1', '/_api#hash', '//_api', '/_api/../secret']) {
    assert.throws(() => assembleCloudflareOutput({ workspaceRoot, outputDir, apiBasePath: invalid }))
  }
})
