import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { setImmediate as immediate, setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseArgs, parseEnv } from 'node:util'

const root = fileURLToPath(new URL('..', import.meta.url))
const [api, web] = [resolve(root, 'apps/api'), resolve(root, 'apps/web')]
const sizes = { desktop: { width: 1440, height: 900 }, mobile: { width: 375, height: 812 } }
const themes = ['light', 'dark']
const options = Object.fromEntries([
  ...'config routes script out web-url api-url login timeout concurrency viewports'.split(' ').map((n) => [n, { type: 'string' }]),
  ...['start-servers', 'preview', 'skip-captures', 'help'].map((n) => [n, { type: 'boolean' }]),
])
const msg = (e) => e instanceof Error ? e.message : String(e)
const asList = (v) => typeof v === 'string' ? [v] : v
const host = (u) => u.hostname.replace(/^\[|\]$/g, '')
const port = (u) => Number(u.port || (u.protocol === 'https:' ? 443 : 80))
const local = (u) => ['127.0.0.1', 'localhost', '::1'].includes(host(u))
const readEnv = (d) => existsSync(resolve(d, '.env')) ? parseEnv(readFileSync(resolve(d, '.env'), 'utf8')) : {}

export function readConfig(args, cwd = process.cwd()) {
  const { values } = parseArgs({ args, options })
  if (values.help) return { help: true }
  const path = values.config && resolve(cwd, values.config)
  const file = path ? JSON.parse(readFileSync(path, 'utf8')) : {}
  const [apiEnv, webEnv] = [api, web].map(readEnv)
  const webAddress = values['web-url'] ?? file.webUrl
  const webUrl = new URL(webAddress ?? `http://127.0.0.1:${process.env.WEB_PORT ?? webEnv.WEB_PORT ?? 5181}`)
  const apiUrl = new URL(values['api-url'] ?? file.apiUrl ?? process.env.VITE_API_URL ?? webEnv.VITE_API_URL ?? `http://127.0.0.1:${apiEnv.API_PORT ?? 5180}`)
  if ([webUrl, apiUrl].some((u) => !['http:', 'https:'].includes(u.protocol) || u.username || u.password)) throw new Error('Use HTTP URLs without credentials.')
  const [timeout, concurrency] = [Number(values.timeout ?? file.timeout ?? 30_000), Number(values.concurrency ?? file.concurrency ?? 4)]
  if (![timeout, concurrency].every((n) => Number.isSafeInteger(n) && n > 0) || timeout > 2_147_483_647) throw new Error('Use positive integers for --timeout and --concurrency.')
  const [, email, password] = values.login?.match(/^([^:]+):(.*)$/s) ?? []
  const login = values.login === undefined ? file.login : { email, password }
  const configured = file.routes ?? []
  const input = values.routes?.split(',').map((e) => { const [, name, p] = e.match(/^([^=]+)=(.+)$/) ?? []; return { ...configured.find((r) => r.name === name), name, path: p } }) ?? configured
  const viewportList = Array.isArray(file.viewports)
  const defaultViewports = values.viewports?.split(',') ?? (viewportList ? file.viewports : ['desktop'])
  const viewportSizes = viewportList ? sizes : { ...sizes, ...file.viewports }
  const routes = input.map((r) => {
    if (typeof r.name !== 'string' || !/^[a-z\d][a-z\d_-]*$/i.test(r.name) || !r.path?.trim()) throw new Error('Each route needs a file-safe name and a path.')
    const url = new URL(r.path, webUrl)
    if (url.origin !== webUrl.origin || url.username || url.password) throw new Error(`Route ${r.name} must use the web origin.`)
    const credentials = r.auth === false ? undefined : r.auth === true ? login ?? {} : r.auth ?? login
    const viewports = [...new Set(r.viewports ?? defaultViewports)]
    const colorModes = asList(r.themes ?? file.themes ?? ['light'])
    const click = asList(r.click ?? [])
    if (!viewports.length || viewports.some((n) => !Object.hasOwn(sizes, n))) throw new Error('Use desktop or mobile viewports.')
    if (!Array.isArray(colorModes) || !colorModes.length || colorModes.some((t) => !themes.includes(t))) throw new Error('Use light or dark themes.')
    if (!Array.isArray(click) || click.some((s) => typeof s !== 'string' || !s.trim())) throw new Error(`Route ${r.name} needs nonempty click selectors.`)
    if (r.waitTimeout !== undefined && (!Number.isSafeInteger(r.waitTimeout) || r.waitTimeout <= 0 || r.waitTimeout > 2_147_483_647)) throw new Error(`Use an integer from 1 to 2147483647 for waitTimeout on route ${r.name}.`)
    return { ...r, url: url.href, credentials, viewports, themes: [...new Set(colorModes)], click }
  })
  if (new Set(routes.map(({ name }) => name.toLowerCase())).size !== routes.length) throw new Error('Route names must be unique.')
  const base = path ? dirname(path) : cwd
  const script = values.script ? resolve(cwd, values.script) : file.script && resolve(base, file.script)
  const skipCaptures = Boolean(values['skip-captures'] ?? file.skipCaptures ?? false)
  const outDir = values.out ? resolve(cwd, values.out) : file.outDir ? resolve(base, file.outDir) : resolve(cwd, '.local/verification/verify-ui')
  if (skipCaptures && !script) throw new Error('Use --skip-captures only with a workflow script.')
  if (!routes.length && !script) throw new Error('Give at least one route or a workflow script.')
  return { webUrl, apiUrl, routes, script, skipCaptures, timeout, concurrency, viewportSizes, login, outDir, start: values['start-servers'] ?? file.startServers ?? !webAddress, preview: values.preview ?? file.preview }
}

export const isExpectedAnonymousMeConsoleError = (text, url, anonymousMe401) =>
  anonymousMe401 && /Failed to load resource: .*status of 401\b/.test(text) && URL.parse(url)?.pathname === '/me'

function ownServers(outDir, signal) {
  const tasks = []
  const send = (pid, sig) => { try { return process.kill(pid, sig) } catch (e) { if (e.code !== 'ESRCH') throw e; return false } }
  const run = (name, cmd, args, cwd, vars) => {
    signal.throwIfAborted()
    const log = resolve(outDir, `${name}.log`)
    const fd = openSync(log, 'w')
    try {
      const child = spawn(cmd, args, { cwd, env: { ...process.env, ...vars }, detached: true, stdio: ['ignore', fd, fd] })
      const task = { pid: child.pid, log }
      task.closed = once(child, 'close').then(([code, sig]) => task.result = sig ?? code, (err) => task.result = err.message)
      tasks.push(task)
      return task
    } finally { closeSync(fd) }
  }
  const start = async ({ apiUrl, webUrl, start: shouldStart, preview, routes }) => {
    const service = async (url, check, boot) => {
      let task, deadline = AbortSignal.any([signal, AbortSignal.timeout(45_000)])
      while (!deadline.aborted) {
        if (task?.result !== undefined) throw new Error(`Server exited (${task.result}). See ${task.log}.`)
        const res = await fetch(check, { redirect: 'manual', signal: AbortSignal.any([deadline, AbortSignal.timeout(1_000)]) }).catch((e) => e.cause)
        await res?.body?.cancel()
        if (res?.status >= 200 && res.status < 400) return
        if (!task && shouldStart && local(url) && res?.code === 'ECONNREFUSED') {
          if (url.protocol !== 'http:') throw new Error(`Use HTTP to start a server at ${url.origin}.`)
          task = await boot()
          deadline = AbortSignal.any([signal, AbortSignal.timeout(45_000)])
        }
        await delay(200, undefined, { signal })
      }
      throw new Error(`HTTP readiness timed out at ${check}.${task ? ` See ${task.log}.` : ''}`)
    }
    await Promise.all([
      (shouldStart && local(apiUrl) || routes.some((r) => r.credentials)) && service(apiUrl, new URL('/health', apiUrl), async () => {
        const build = run('api-build', 'pnpm', ['exec', 'turbo', 'run', 'build', '--filter=@southneuhof/api'], root)
        if (await build.closed !== 0) throw new Error(`api-build failed (${build.result}). See ${build.log}.`)
        return run('api', process.execPath, ['--env-file-if-exists=.env', 'dist/server.mjs'], api, { API_PORT: String(port(apiUrl)), BETTER_AUTH_URL: apiUrl.origin, APP_ORIGIN: webUrl.origin })
      }),
      service(webUrl, webUrl, () => run('web', process.execPath, ['node_modules/vite/bin/vite.js', ...(preview ? ['preview'] : []), '--host', host(webUrl), '--port', String(port(webUrl)), '--strictPort'], web, { WEB_PORT: String(port(webUrl)), VITE_API_URL: apiUrl.origin })),
    ])
  }
  const close = async () => {
    const groups = () => tasks.map(({ pid }) => pid).filter(Boolean).map((p) => process.platform === 'win32' ? p : -p).filter((g) => send(g, 0))
    for (const sig of ['SIGTERM', 'SIGKILL']) {
      for (const g of groups()) send(g, sig)
      const deadline = Date.now() + 2_000
      while (groups().length && Date.now() < deadline) await delay(50)
    }
    if (groups().length) throw new Error('An owned process group did not stop.')
    await Promise.all(tasks.map(({ closed }) => closed))
  }
  return { start, close }
}

function browserHelpers(browser, { apiUrl, webUrl, timeout, login }) {
  const [pages, contactSheetContexts, authenticated] = [new WeakMap(), new WeakSet(), new WeakSet()]
  const [workflowBrowserErrors, workflowClientErrors, sessions] = [[], [], new Map()]
  const me = new URL('/me', apiUrl).href
  browser.on('context', (ctx) => ctx.on('page', (page) => {
    if (contactSheetContexts.has(ctx)) return
    const state = { errors: [], clientErrors: [], onFatal: undefined }
    pages.set(page, state)
    const record = (e) => { state.errors.push(e); workflowBrowserErrors.push(e); state.onFatal?.(new Error(state.errors.join('\n'))) }
    page.on('pageerror', (e) => record(`pageerror: ${e.message}`))
    page.on('console', (entry) => {
      if (entry.type() === 'error' && !isExpectedAnonymousMeConsoleError(entry.text(), entry.location().url, entry.location().url === me && !authenticated.has(ctx))) record(`console.error: ${entry.text()}`)
    })
    page.on('response', (res) => {
      const [status, url] = [res.status(), res.url()]
      if (status >= 500) record(`HTTP ${status}: ${url}`)
      else if (status >= 400 && !(status === 401 && url === me && !authenticated.has(ctx))) { state.clientErrors.push(`HTTP ${status}: ${url}`); workflowClientErrors.push(`HTTP ${status}: ${url}`) }
    })
  }))
  const newContext = async (opts = {}) => { const ctx = await browser.newContext({ baseURL: webUrl.href, viewport: sizes.desktop, reducedMotion: 'reduce', ...opts }); ctx.setDefaultTimeout(timeout); return ctx }
  const loginContext = ({ email, password } = login ?? {}) => {
    if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) throw new Error('Login requires an email and a password.')
    const key = JSON.stringify([email, password])
    if (!sessions.has(key)) sessions.set(key, (async () => {
      const ctx = await newContext(); authenticated.add(ctx)
      const res = await ctx.request.post(new URL('/api/auth/sign-in/email', apiUrl).href, { data: { email, password }, headers: { Origin: webUrl.origin }, maxRedirects: 0, timeout })
      if (!res.ok() || !(await res.json()).user) throw new Error(`Sign-in failed (HTTP ${res.status()}).`)
      await res.dispose()
      return ctx
    })())
    return sessions.get(key)
  }
  const assertPageClean = async (page) => {
    const { overflow, brokenImages } = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth > innerWidth + 1,
      brokenImages: Array.from(document.images).filter((i) => i.complete && i.naturalWidth === 0 && i.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && i.getBoundingClientRect().width > 0 && i.getBoundingClientRect().height > 0).map((i) => i.currentSrc || i.getAttribute('src') || '(no source)'),
    }))
    const errors = [...(pages.get(page)?.errors ?? []), ...(overflow ? ['Horizontal page overflow.'] : []), ...(brokenImages.length ? [`Broken images: ${brokenImages.join(', ')}`] : [])]
    if (errors.length) throw new Error(errors.join('\n'))
  }
  return { newContext, loginContext, assertPageClean, authenticated, pages, workflowBrowserErrors, workflowClientErrors, contactSheetContexts }
}

async function captureRoutes(config, helpers, captures, signal) {
  const queue = config.routes.flatMap((route) => route.viewports.flatMap((viewport) => route.themes.map((theme) => ({ route, result: { route: route.name, viewport, theme } }))))
  captures.push(...queue.map(({ result }) => result))
  const contexts = new Map()
  const origins = [config.webUrl.origin, config.apiUrl.origin]
  const openContext = async (creds, viewport, theme) => {
    const session = creds && await helpers.loginContext(creds)
    const ctx = await helpers.newContext({ storageState: await session?.storageState(), colorScheme: theme, viewport: config.viewportSizes[viewport] })
    if (session) helpers.authenticated.add(ctx)
    try { await ctx.addInitScript(({ origin, theme }) => { if (location.origin === origin) try { localStorage.setItem('colorPreference', JSON.stringify(theme)) } catch {} }, { origin: config.webUrl.origin, theme }); return ctx }
    catch (e) { await ctx.close(); throw e }
  }
  const capture = async (route, result) => {
    const key = JSON.stringify([route.credentials && [route.credentials.email, route.credentials.password], result.theme, result.viewport])
    if (!contexts.has(key)) contexts.set(key, openContext(route.credentials, result.viewport, result.theme))
    const page = await (await contexts.get(key)).newPage()
    const state = helpers.pages.get(page)
    const waitTimeout = route.waitTimeout ?? Math.min(config.timeout, 10_000)
    const waitVisible = async (loc) => {
      if (state.errors.length) throw new Error(state.errors.join('\n'))
      const fatal = new Promise((_, rej) => { state.onFatal = rej })
      try { await Promise.race([loc.first().waitFor({ state: 'visible', timeout: waitTimeout }), fatal]) } finally { state.onFatal = undefined }
    }
    try {
      const pending = new Set()
      let quiet = Date.now()
      const start = quiet
      page.on('request', (r) => { if (origins.includes(new URL(r.url()).origin)) pending.add(r) })
      const finish = (r) => { if (pending.delete(r)) quiet = Date.now() }
      page.on('requestfinished', finish).on('requestfailed', finish)
      const res = await page.goto(route.url, { waitUntil: 'domcontentloaded' })
      if (res?.status() >= 400) throw new Error(`Navigation failed (HTTP ${res.status()}).`)
      const settle = async (since = Date.now()) => {
        quiet = Math.max(since, quiet)
        while (pending.size || Date.now() - quiet < 150) { if (page.isClosed() || Date.now() - since >= config.timeout) throw new Error('Local requests did not settle.'); await delay(50, undefined, { signal }) }
      }
      await settle(start)
      if (state.errors.length) throw new Error(state.errors.join('\n'))
      const dest = new URL(page.url())
      if (dest.origin !== config.webUrl.origin) throw new Error('The route redirected to another origin.')
      if (route.credentials && dest.pathname === '/auth/login' && new URL(route.url).pathname !== '/auth/login') throw new Error('The route redirected to login.')
      if (route.waitFor) await waitVisible(page.getByText(route.waitFor))
      if (route.selector) await waitVisible(page.locator(route.selector))
      for (const s of route.click) await page.locator(s).click()
      if (route.click.length) await settle()
      const screenshot = `${route.name}-${result.viewport}-${result.theme}.png`
      await page.screenshot({ path: resolve(config.outDir, screenshot), fullPage: true })
      result.screenshot = screenshot
      await helpers.assertPageClean(page)
    } catch (e) { if (state.clientErrors.length) throw new Error([msg(e), ...state.clientErrors].join('\n')); throw e }
    finally { await page.close() }
  }
  try {
    await Promise.all(Array.from({ length: Math.min(config.concurrency, queue.length) }, async () => {
      while (queue.length && !signal.aborted) {
        const { route, result } = queue.shift()
        try { await capture(route, result); result.ok = true } catch (e) { Object.assign(result, { ok: false, error: msg(e) }) }
      }
    }))
  } finally { await Promise.all([...contexts.values()].map((p) => p.then((c) => c.close(), () => {}))) }
}

async function verify(config) {
  const { outDir, apiUrl, webUrl } = config
  mkdirSync(outDir, { recursive: true })
  const report = { webUrl: webUrl.href, apiUrl: apiUrl.href, captures: [], errors: [] }
  const controller = new AbortController()
  const { signal } = controller
  const servers = ownServers(outDir, signal)
  const abort = (e) => controller.abort(e)
  process.on('unhandledRejection', abort).on('uncaughtException', abort).on('SIGINT', (e) => abort(`Verification interrupted by ${e}.`)).on('SIGTERM', (e) => abort(`Verification interrupted by ${e}.`))
  const stopped = new Promise((_, rej) => signal.addEventListener('abort', () => rej(signal.reason), { once: true }))
  let browser, workflowTimer, workflowBrowserErrors, workflowClientErrors
  const recordError = (e) => report.errors.push(msg(e))
  const work = async () => {
    const { chromium } = createRequire(resolve(web, 'package.json'))('@playwright/test')
    browser = chromium.launch({ timeout: config.timeout, handleSIGINT: false, handleSIGTERM: false, handleSIGHUP: false })
    const [active] = await Promise.all([browser, servers.start(config)])
    signal.throwIfAborted()
    const helpers = browserHelpers(active, config)
    if (!config.skipCaptures) await captureRoutes(config, helpers, report.captures, signal)
    const okCaps = report.captures.filter(({ ok }) => ok)
    const contactSheet = okCaps.length >= 2 && !signal.aborted ? (async () => {
      const sheetPath = resolve(outDir, 'contact-sheet.png')
      const ctx = await active.newContext({ viewport: { width: sizes.desktop.width, height: 1 } })
      helpers.contactSheetContexts.add(ctx)
      try {
        const page = await ctx.newPage()
        const panels = okCaps.map(({ route, viewport, theme, screenshot }) => `<figure><figcaption>${route} · ${viewport} · ${theme}</figcaption><img src="data:image/png;base64,${readFileSync(resolve(outDir, screenshot)).toString('base64')}"></figure>`).join('')
        await page.setContent(`<!doctype html><style>body{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;margin:16px;background:#e5e7eb;font:18px system-ui}figure{margin:0}figcaption{padding:8px;background:white}img{display:block;width:100%}</style>${panels}`, { timeout: config.timeout })
        await page.screenshot({ path: sheetPath, fullPage: true, timeout: config.timeout })
        report.contactSheet = sheetPath
      } finally { await ctx.close() }
    })() : undefined
    if (!config.script || signal.aborted) return contactSheet
    report.workflow = { path: config.script, ok: false }
    ;({ workflowBrowserErrors, workflowClientErrors } = helpers)
    workflowBrowserErrors.length = workflowClientErrors.length = 0
    const deadline = Math.min(Math.max(config.timeout * 4, 120_000), 2_147_483_647)
    workflowTimer = setTimeout(() => abort(new Error(`Workflow timed out after ${deadline} ms.`)), deadline)
    const wf = import(pathToFileURL(config.script).href).then(async ({ default: runWorkflow }) => {
      signal.throwIfAborted()
      const { newContext, loginContext, assertPageClean } = helpers
      await runWorkflow({ browser: active, newContext, loginContext, assertPageClean, webUrl: webUrl.origin, apiUrl: apiUrl.origin, outDir })
      report.workflow.ok = true
    })
    await Promise.all([contactSheet?.catch(recordError), wf.catch(recordError).finally(() => clearTimeout(workflowTimer))])
  }
  await Promise.race([work(), stopped]).catch((e) => { recordError(e); abort(e) })
  clearTimeout(workflowTimer)
  for (const r of await Promise.allSettled([servers.close(), browser?.then((a) => a.close(), () => {})])) if (r.status === 'rejected') report.errors.push(msg(r.reason))
  await immediate()
  if (signal.aborted) { const reason = msg(signal.reason); if (!report.errors.includes(reason)) report.errors.push(reason); if (report.workflow) report.workflow.ok = false }
  const browserErrors = [...(workflowBrowserErrors ?? []), ...(workflowClientErrors ?? [])]
  if (!report.workflow?.ok && browserErrors.length) report.browserErrors = browserErrors
  const failedCaptures = report.captures.filter((c) => !c.ok).map(({ route, viewport, theme, error }) => ({ route, viewport, theme, error }))
  report.ok = failedCaptures.length === 0 && report.errors.length === 0
  const reportPath = resolve(outDir, 'report.json')
  writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`)
  const summary = JSON.stringify({ ok: report.ok, captures: report.captures.length, failures: failedCaptures.length, workflow: report.workflow?.ok, errors: report.errors, browserErrors: report.browserErrors, report: reportPath, contactSheet: report.contactSheet, failedCaptures: failedCaptures.length > 0 ? failedCaptures : undefined })
  await new Promise((done) => process.stdout.write(`${summary}\n`, done))
  process.exit(report.ok ? 0 : 1)
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  try {
    const config = readConfig(process.argv.slice(process.argv[2] === '--' ? 3 : 2))
    if (config.help) console.log(`Usage: pnpm verify:ui ${Object.keys(options).map((n) => `[--${n}${options[n].type === 'string' ? ' <value>' : ''}]`).join(' ')}`)
    else await verify(config)
  } catch (e) { console.error(`verify:ui: ${msg(e)}`); process.exitCode = 1 }
}
