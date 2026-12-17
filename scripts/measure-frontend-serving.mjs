import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, relative, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { brotliCompressSync, constants as zlibConstants, gzipSync } from 'node:zlib'

const repoRoot = resolve(import.meta.dirname, '..')
const webRoot = join(repoRoot, 'apps/web')
const distDir = join(webRoot, 'dist')
const apiOrigin = 'http://api.carta.local'

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.avif': 'image/avif',
}

const compressibleExtensions = new Set(['.html', '.js', '.mjs', '.css', '.svg', '.json', '.webmanifest', '.txt'])

const allPermissions = [
  'detail-permissions',
  'delete-roles',
  'detail-roles',
  'update-roles',
  'detail-users',
  'update-users',
  'list-permissions',
  'create-roles',
  'list-roles',
  'create-users',
  'list-users',
  'create-role-permissions',
  'delete-role-permissions',
  'create-role-assignments',
  'delete-role-assignments',
  'list-role-permissions',
  'list-role-assignments',
]

function parseArgs(argv) {
  const options = { runs: 3, skipBuild: false, churn: false, json: false }
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === '--skip-build') options.skipBuild = true
    else if (arg === '--churn') options.churn = true
    else if (arg === '--json') options.json = true
    else if (arg === '--runs' && argv[i + 1]) {
      options.runs = Number.parseInt(argv[i + 1], 10)
      i += 1
    }
  }
  if (!Number.isInteger(options.runs) || options.runs < 1) {
    throw new Error('Invalid --runs value. Provide an integer greater than or equal to 1.')
  }
  return options
}

function assetCategory(pathname) {
  const ext = extname(pathname).toLowerCase()
  if (ext === '.js' || ext === '.mjs') return 'js'
  if (ext === '.css') return 'css'
  if (ext === '.woff2' || ext === '.woff' || ext === '.ttf') return 'font'
  if (ext === '.webp' || ext === '.png' || ext === '.jpg' || ext === '.jpeg' || ext === '.ico' || ext === '.avif' || ext === '.svg') return 'image'
  if (ext === '.html' || ext === '') return 'html'
  return 'other'
}

function buildWeb() {
  execFileSync('pnpm', ['--filter', '@southneuhof/framework-web', 'build-only'], {
    cwd: repoRoot,
    env: { ...process.env, VITE_API_URL: apiOrigin },
    stdio: 'pipe',
  })
}

function walkFiles(dir) {
  const results = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) results.push(...walkFiles(full))
    else results.push(full)
  }
  return results.sort()
}

function auditDist() {
  const allFiles = walkFiles(distDir)
  const sourceFiles = allFiles.filter((file) => !file.endsWith('.br') && !file.endsWith('.gz'))
  let rawBytes = 0
  let br11Bytes = 0
  let gzipBytes = 0
  let compressibleCount = 0
  let precompressedBrCount = 0
  let precompressedGzCount = 0
  const files = []

  for (const file of sourceFiles) {
    const rel = relative(distDir, file)
    const ext = extname(file).toLowerCase()
    const raw = readFileSync(file)
    const rawSize = raw.length
    const compressible = compressibleExtensions.has(ext)
    const brPath = `${file}.br`
    const gzPath = `${file}.gz`
    const hasBr = existsSync(brPath)
    const hasGz = existsSync(gzPath)
    const br11 = compressible
      ? (hasBr ? statSync(brPath).size : brotliCompressSync(raw, { params: { [zlibConstants.BROTLI_PARAM_QUALITY]: 11 } }).length)
      : rawSize
    const gz = compressible ? (hasGz ? statSync(gzPath).size : gzipSync(raw, { level: 9 }).length) : rawSize

    rawBytes += rawSize
    br11Bytes += br11
    gzipBytes += gz
    if (compressible) {
      compressibleCount += 1
      if (hasBr) precompressedBrCount += 1
      if (hasGz) precompressedGzCount += 1
    }

    files.push({
      path: `/${rel}`,
      category: assetCategory(rel),
      rawBytes: rawSize,
      br11Bytes: br11,
      gzipBytes: gz,
      hasBr,
      hasGz,
      sha256: createHash('sha256').update(raw).digest('hex').slice(0, 16),
    })
  }

  return {
    fileCount: sourceFiles.length,
    rawBytes,
    br11Bytes,
    gzipBytes,
    compressibleCount,
    precompressedBrCount,
    precompressedGzCount,
    precompressedBrPct: compressibleCount === 0 ? 100 : Math.round((precompressedBrCount / compressibleCount) * 1000) / 10,
    precompressedGzPct: compressibleCount === 0 ? 100 : Math.round((precompressedGzCount / compressibleCount) * 1000) / 10,
    files,
  }
}

function createStaticServer() {
  const dynamicBrCache = new Map()
  let activeLog = null

  const server = createServer((req, res) => {
    const url = new URL(req.url || '/', 'http://localhost')
    const rawPathname = decodeURIComponent(url.pathname)
    let resolvedPath = resolve(distDir, `.${rawPathname}`)
    if (!resolvedPath.startsWith(distDir)) {
      res.writeHead(403)
      res.end('Forbidden')
      return
    }

    let servedPathname = rawPathname
    if (rawPathname === '/' || (!existsSync(resolvedPath) && !rawPathname.startsWith('/assets/') && extname(rawPathname) === '')) {
      resolvedPath = join(distDir, 'index.html')
      servedPathname = '/index.html'
    } else if (existsSync(resolvedPath) && statSync(resolvedPath).isDirectory()) {
      resolvedPath = join(resolvedPath, 'index.html')
      servedPathname = `${rawPathname.replace(/\/$/, '')}/index.html`
    }

    if (!existsSync(resolvedPath) || statSync(resolvedPath).isDirectory()) {
      const body = Buffer.from('Not Found')
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', 'Content-Length': String(body.length) })
      res.end(body)
      activeLog?.push({
        pathname: rawPathname,
        servedPathname: rawPathname,
        status: 404,
        encoding: 'identity',
        wireBytes: body.length,
        rawBytes: body.length,
        category: assetCategory(rawPathname),
        precompressed: null,
      })
      return
    }

    const raw = readFileSync(resolvedPath)
    const ext = extname(resolvedPath).toLowerCase()
    const mime = mimeTypes[ext] || 'application/octet-stream'
    const etag = `"${createHash('sha256').update(raw).digest('hex').slice(0, 16)}"`
    const isHashedAsset = servedPathname.startsWith('/assets/')
    const cacheControl = isHashedAsset ? 'public, max-age=31536000, immutable' : 'no-cache'

    if (req.headers['if-none-match'] === etag) {
      res.writeHead(304, { ETag: etag, 'Cache-Control': cacheControl })
      res.end()
      activeLog?.push({
        pathname: rawPathname,
        servedPathname,
        status: 304,
        encoding: 'not-modified',
        wireBytes: 0,
        rawBytes: 0,
        category: assetCategory(servedPathname),
        precompressed: null,
      })
      return
    }

    const acceptEncoding = String(req.headers['accept-encoding'] || '')
    const compressible = compressibleExtensions.has(ext)
    let payload = raw
    let encoding = 'identity'
    let precompressed = null

    if (compressible && acceptEncoding.includes('br')) {
      const brFile = `${resolvedPath}.br`
      if (existsSync(brFile)) {
        payload = readFileSync(brFile)
        encoding = 'br'
        precompressed = true
      } else {
        let cached = dynamicBrCache.get(resolvedPath)
        if (!cached) {
          cached = brotliCompressSync(raw, { params: { [zlibConstants.BROTLI_PARAM_QUALITY]: 4 } })
          dynamicBrCache.set(resolvedPath, cached)
        }
        payload = cached
        encoding = 'br'
        precompressed = false
      }
    } else if (compressible && acceptEncoding.includes('gzip')) {
      const gzFile = `${resolvedPath}.gz`
      if (existsSync(gzFile)) {
        payload = readFileSync(gzFile)
        encoding = 'gzip'
        precompressed = true
      } else {
        payload = gzipSync(raw, { level: 6 })
        encoding = 'gzip'
        precompressed = false
      }
    }

    const headers = {
      'Content-Type': mime,
      'Content-Length': String(payload.length),
      'Cache-Control': cacheControl,
      ETag: etag,
      Vary: 'Accept-Encoding',
    }
    if (encoding !== 'identity') headers['Content-Encoding'] = encoding

    res.writeHead(200, headers)
    res.end(payload)

    activeLog?.push({
      pathname: rawPathname,
      servedPathname,
      status: 200,
      encoding,
      wireBytes: payload.length,
      rawBytes: raw.length,
      category: assetCategory(servedPathname),
      precompressed,
    })
  })

  return {
    async start() {
      await new Promise((resolveStart) => server.listen(0, '127.0.0.1', resolveStart))
      const address = server.address()
      return `http://localhost:${address.port}`
    },
    setLog(log) {
      activeLog = log
    },
    clearCache() {
      dynamicBrCache.clear()
    },
    async close() {
      server.closeAllConnections()
      await new Promise((resolveClose) => server.close(resolveClose))
    },
  }
}

async function loadPlaywright() {
  const entry = pathToFileURL(join(webRoot, 'node_modules/@playwright/test/index.mjs')).href
  const mod = await import(entry)
  return mod.chromium ?? mod.default?.chromium
}

function summarizeRequests(requests, errors, workChecks) {
  const byCategory = {
    js: { wireBytes: 0, rawBytes: 0, requests: 0 },
    css: { wireBytes: 0, rawBytes: 0, requests: 0 },
    font: { wireBytes: 0, rawBytes: 0, requests: 0 },
    image: { wireBytes: 0, rawBytes: 0, requests: 0 },
    html: { wireBytes: 0, rawBytes: 0, requests: 0 },
    other: { wireBytes: 0, rawBytes: 0, requests: 0 },
  }

  let wireBytes = 0
  let rawBytes = 0
  let precompressedHits = 0
  let dynamicCompressions = 0
  let failedStaticRequests = 0
  let nonBrCompressibleRequests = 0
  const assetList = []

  for (const req of requests) {
    wireBytes += req.wireBytes
    rawBytes += req.rawBytes
    byCategory[req.category].wireBytes += req.wireBytes
    byCategory[req.category].rawBytes += req.rawBytes
    byCategory[req.category].requests += 1
    if (req.status >= 400) failedStaticRequests += 1
    if (req.precompressed === true) precompressedHits += 1
    if (req.precompressed === false) dynamicCompressions += 1
    if (compressibleExtensions.has(extname(req.servedPathname).toLowerCase()) && req.status === 200 && req.encoding !== 'br') {
      nonBrCompressibleRequests += 1
    }
    assetList.push({
      path: req.servedPathname,
      category: req.category,
      encoding: req.encoding,
      wireBytes: req.wireBytes,
      rawBytes: req.rawBytes,
      precompressed: req.precompressed,
    })
  }

  const fixedAssetWireBytes = byCategory.font.wireBytes + byCategory.image.wireBytes
  const optimizableWireBytes = wireBytes - fixedAssetWireBytes
  const compressibleServed = precompressedHits + dynamicCompressions

  return {
    wireBytes,
    optimizableWireBytes,
    fixedAssetWireBytes,
    rawBytes,
    requests: requests.length,
    precompressedHits,
    dynamicCompressions,
    precompressedPct: compressibleServed === 0 ? 100 : Math.round((precompressedHits / compressibleServed) * 1000) / 10,
    nonBrCompressibleRequests,
    failedStaticRequests,
    errors: errors.length + failedStaticRequests,
    errorDetails: errors,
    workChecksPassed: workChecks.passed,
    workChecksTotal: workChecks.total,
    byCategory,
    assets: assetList.sort((a, b) => b.wireBytes - a.wireBytes),
  }
}

async function attachApiStubs(context, webOrigin, state, errors) {
  const corsHeaders = {
    'Access-Control-Allow-Origin': webOrigin,
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Methods': 'GET,POST,PATCH,PUT,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'content-type',
  }

  await context.route(`${apiOrigin}/**`, async (route) => {
    const req = route.request()
    const method = req.method()
    const url = new URL(req.url())
    const path = url.pathname

    if (method === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: corsHeaders })
      return
    }

    const json = (status, body) =>
      route.fulfill({
        status,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

    if (method === 'GET' && path === '/me') {
      if (!state.signedIn) {
        await json(401, { error: 'UNAUTHORIZED', message: 'Unauthorized' })
        return
      }
      await json(200, {
        data: {
          userId: 'user-1',
          user: { id: 'user-1', name: 'Alice Admin', email: 'alice@example.com', statusCode: 'active' },
          roleCodes: ['admin'],
          permissions: allPermissions,
        },
      })
      return
    }

    if (method === 'POST' && path === '/api/auth/sign-in/email') {
      state.signedIn = true
      await json(200, {
        data: {
          user: { id: 'user-1', name: 'Alice Admin', email: 'alice@example.com' },
        },
      })
      return
    }

    if (method === 'GET' && path === '/users/list') {
      await json(200, {
        data: [
          {
            id: 'user-1',
            name: 'Alice Admin',
            email: 'alice@example.com',
            emailVerified: true,
            image: null,
            statusCode: 'active',
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          },
          {
            id: 'user-2',
            name: 'Bob Operator',
            email: 'bob@example.com',
            emailVerified: true,
            image: null,
            statusCode: 'active',
            createdAt: '2026-01-02T00:00:00.000Z',
            updatedAt: '2026-01-02T00:00:00.000Z',
          },
        ],
        meta: { page: 1, pageSize: 10, total: 2 },
      })
      return
    }

    if (method === 'GET' && path === '/roles/list') {
      await json(200, {
        data: [
          {
            id: 'role-1',
            roleCode: 'admin',
            name: 'Administrator',
            description: 'Full system access',
            active: true,
            createdByUserId: null,
            updatedByUserId: null,
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          },
        ],
        meta: { page: 1, pageSize: 200, total: 1 },
      })
      return
    }

    errors.push(`Unstubbed API call: ${method} ${path}`)
    await json(500, { error: 'UNSTUBBED', message: `Unstubbed API call: ${method} ${path}` })
  })
}

async function runJourney(browser, serverControl, webOrigin, kind) {
  const requests = []
  const errors = []
  const state = { signedIn: kind === 'cold_users' }
  const workChecks = { passed: 0, total: kind === 'full_session' ? 4 : 1 }

  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  await attachApiStubs(context, webOrigin, state, errors)
  const page = await context.newPage()
  page.setDefaultTimeout(6000)

  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`))
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const text = msg.text()
      if (!state.signedIn && text.includes('status of 401')) return
      errors.push(`console.error: ${text}`)
    }
  })
  page.on('requestfailed', (req) => {
    errors.push(`requestfailed: ${req.url()} (${req.failure()?.errorText || 'unknown'})`)
  })

  serverControl.setLog(requests)
  try {
    if (kind === 'cold_login') {
      await page.goto(`${webOrigin}/auth/login`, { waitUntil: 'networkidle' })
      await page.getByRole('button', { name: 'Login', exact: true }).waitFor({ state: 'visible', timeout: 10000 })
      workChecks.passed += 1
    } else if (kind === 'cold_users') {
      await page.goto(`${webOrigin}/settings/users`, { waitUntil: 'networkidle' })
      await page.locator('.is-table-cell-value').getByText('Alice Admin', { exact: true }).waitFor({ state: 'visible', timeout: 10000 })
      workChecks.passed += 1
    } else if (kind === 'full_session') {
      await page.goto(`${webOrigin}/auth/login`, { waitUntil: 'networkidle' })
      await page.getByRole('button', { name: 'Login', exact: true }).waitFor({ state: 'visible', timeout: 10000 })
      workChecks.passed += 1

      await page.getByRole('textbox').first().fill('alice@example.com')
      await page.locator('input[type="password"]').fill('password123')
      await page.getByRole('button', { name: 'Login', exact: true }).click()
      await page.waitForURL((url) => url.pathname === '/dashboard', { timeout: 10000 })
      await page.waitForLoadState('networkidle')
      await page.getByText('Dashboard').first().waitFor({ state: 'visible', timeout: 10000 })
      workChecks.passed += 1

      const usersLink = page.getByRole('link', { name: 'Users', exact: true })
      if (!(await usersLink.isVisible())) {
        await page.getByRole('button', { name: 'Settings' }).first().click()
      }
      await usersLink.click()
      await page.waitForURL((url) => url.pathname === '/settings/users', { timeout: 10000 })
      await page.waitForLoadState('networkidle')
      await page.locator('.is-table-cell-value').getByText('Alice Admin', { exact: true }).waitFor({ state: 'visible', timeout: 10000 })
      workChecks.passed += 1

      const createLink = page.locator('a[href*="/settings/users/create"]').first()
      await createLink.waitFor({ state: 'visible', timeout: 10000 })
      await createLink.click()
      await page.waitForURL((url) => url.pathname === '/settings/users/create', { timeout: 10000 })
      await page.waitForLoadState('networkidle')
      await page.getByText('Administrator', { exact: true }).waitFor({ state: 'visible', timeout: 10000 })
      workChecks.passed += 1
    }
  } catch (err) {
    errors.push(`journey_exception(${kind}): ${err instanceof Error ? err.message : String(err)}`)
  } finally {
    serverControl.setLog(null)
    await context.close()
  }

  return summarizeRequests(requests, errors, workChecks)
}

function medianAndRange(values) {
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  const median = sorted.length % 2 === 1 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2)
  return { median, min: sorted[0], max: sorted[sorted.length - 1] }
}

function aggregateRuns(runs) {
  const wire = medianAndRange(runs.map((r) => r.wireBytes))
  const optimizable = medianAndRange(runs.map((r) => r.optimizableWireBytes))
  const fixed = medianAndRange(runs.map((r) => r.fixedAssetWireBytes))
  const raw = medianAndRange(runs.map((r) => r.rawBytes))
  const requests = medianAndRange(runs.map((r) => r.requests))
  const errors = runs.reduce((sum, r) => sum + r.errors, 0)
  const sample = runs[Math.floor(runs.length / 2)]

  return {
    runs: runs.length,
    wireBytes: wire,
    optimizableWireBytes: optimizable,
    fixedAssetWireBytes: fixed,
    rawBytes: raw,
    requests,
    precompressedPct: sample.precompressedPct,
    precompressedHits: sample.precompressedHits,
    dynamicCompressions: sample.dynamicCompressions,
    nonBrCompressibleRequests: runs.reduce((sum, r) => sum + r.nonBrCompressibleRequests, 0),
    errors,
    errorDetails: runs.flatMap((r) => r.errorDetails),
    workChecksPassed: sample.workChecksPassed,
    workChecksTotal: sample.workChecksTotal,
    byCategory: sample.byCategory,
    assets: sample.assets,
  }
}

async function measureDeployChurn(browser, serverControl, webOrigin, sessionAssets) {
  const targetFile = join(webRoot, 'src/routes/(authenticated)/dashboard/index.route.vue')
  const original = readFileSync(targetFile, 'utf8')
  const beforePaths = new Set(sessionAssets.map((a) => a.path))

  try {
    const mutated = original.replace('Dashboard', 'Dashboard ')
    if (mutated === original) throw new Error('Could not mutate dashboard route for churn measurement.')
    writeFileSync(targetFile, mutated, 'utf8')
    buildWeb()
    serverControl.clearCache()
    const afterRun = await runJourney(browser, serverControl, webOrigin, 'full_session')
    if (afterRun.errors > 0) throw new Error(`Churn run failed: ${afterRun.errorDetails.join('; ')}`)
    const changed = afterRun.assets.filter((a) => !beforePaths.has(a.path) || a.path === '/index.html')
    const redownloadWireBytes = changed.reduce((sum, a) => sum + a.wireBytes, 0)
    return { redownloadWireBytes, changedCount: changed.length, changed }
  } finally {
    writeFileSync(targetFile, original, 'utf8')
    buildWeb()
    serverControl.clearCache()
  }
}

function formatKiB(bytes) {
  return `${(bytes / 1024).toFixed(2)} KiB`
}

function printReport(report) {
  const fs = report.journeys.full_session
  const cl = report.journeys.cold_login
  const cu = report.journeys.cold_users
  const dist = report.dist

  console.log('=== Frontend Serving Metrics ===')
  console.log(`Primary (full_session wire): ${formatKiB(fs.wireBytes.median)} (${fs.wireBytes.median} B, median of ${fs.runs}, range ${fs.wireBytes.min}..${fs.wireBytes.max})`)
  console.log(`  Optimizable (js+css+html+other): ${formatKiB(fs.optimizableWireBytes.median)} (${fs.optimizableWireBytes.median} B)`)
  console.log(`  Fixed assets (font+image):       ${formatKiB(fs.fixedAssetWireBytes.median)} (${fs.fixedAssetWireBytes.median} B)`)
  console.log(`  Raw uncompressed:                ${formatKiB(fs.rawBytes.median)} (${fs.rawBytes.median} B)`)
  console.log(`  Static requests:                 ${fs.requests.median} (range ${fs.requests.min}..${fs.requests.max})`)
  console.log(`  Precompressed served:            ${fs.precompressedPct}% (${fs.precompressedHits} precompressed, ${fs.dynamicCompressions} dynamic br)`)
  console.log(`  Checks / Errors:                 work ${fs.workChecksPassed}/${fs.workChecksTotal}, errors ${fs.errors}, non-br ${fs.nonBrCompressibleRequests}`)
  console.log('  By category:')
  for (const [cat, stats] of Object.entries(fs.byCategory)) {
    if (stats.requests > 0) {
      console.log(`    ${cat.padEnd(6)} ${formatKiB(stats.wireBytes).padStart(10)} wire | ${formatKiB(stats.rawBytes).padStart(11)} raw | ${stats.requests} req`)
    }
  }
  console.log(`Cold login:  ${formatKiB(cl.wireBytes.median)} wire (${cl.requests.median} req, opt ${formatKiB(cl.optimizableWireBytes.median)}, errors ${cl.errors}, work ${cl.workChecksPassed}/${cl.workChecksTotal})`)
  console.log(`Cold users:  ${formatKiB(cu.wireBytes.median)} wire (${cu.requests.median} req, opt ${formatKiB(cu.optimizableWireBytes.median)}, errors ${cu.errors}, work ${cu.workChecksPassed}/${cu.workChecksTotal})`)
  console.log(`Dist total:  ${dist.fileCount} files | ${formatKiB(dist.br11Bytes)} br11 | ${formatKiB(dist.gzipBytes)} gz | ${formatKiB(dist.rawBytes)} raw | precompressed br ${dist.precompressedBrPct}% gz ${dist.precompressedGzPct}%`)
  if (report.churn) {
    console.log(`Deploy churn (1-line dashboard edit): ${formatKiB(report.churn.redownloadWireBytes)} (${report.churn.changedCount} changed session files: ${report.churn.changed.map((c) => c.path).join(', ')})`)
  }
  console.log('Top 12 full_session assets by wire bytes:')
  for (const asset of fs.assets.slice(0, 12)) {
    console.log(`  ${formatKiB(asset.wireBytes).padStart(10)} wire | ${formatKiB(asset.rawBytes).padStart(11)} raw | ${asset.encoding.padEnd(8)} | ${asset.path}`)
  }
  if (fs.errorDetails.length || cl.errorDetails.length || cu.errorDetails.length) {
    console.log('Errors:')
    for (const err of [...fs.errorDetails, ...cl.errorDetails, ...cu.errorDetails]) console.log(`  - ${err}`)
  }
}

async function main() {
  const options = parseArgs(process.argv.slice(2))
  if (!options.skipBuild) buildWeb()

  const dist = auditDist()
  const serverControl = createStaticServer()
  const webOrigin = await serverControl.start()
  const chromium = await loadPlaywright()
  const browser = await chromium.launch()

  const journeyRuns = { full_session: [], cold_login: [], cold_users: [] }
  let churn = null
  try {
    for (let i = 0; i < options.runs; i += 1) {
      journeyRuns.full_session.push(await runJourney(browser, serverControl, webOrigin, 'full_session'))
      journeyRuns.cold_login.push(await runJourney(browser, serverControl, webOrigin, 'cold_login'))
      journeyRuns.cold_users.push(await runJourney(browser, serverControl, webOrigin, 'cold_users'))
    }
    if (options.churn) {
      churn = await measureDeployChurn(browser, serverControl, webOrigin, journeyRuns.full_session[0].assets)
    }
  } finally {
    await browser.close()
    await serverControl.close()
  }

  const journeys = {
    full_session: aggregateRuns(journeyRuns.full_session),
    cold_login: aggregateRuns(journeyRuns.cold_login),
    cold_users: aggregateRuns(journeyRuns.cold_users),
  }

  const report = { journeys, dist, churn }

  if (options.json) console.log(JSON.stringify(report, null, 2))
  else printReport(report)

  const totalErrors = journeys.full_session.errors + journeys.cold_login.errors + journeys.cold_users.errors
  if (totalErrors > 0) process.exitCode = 1
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
