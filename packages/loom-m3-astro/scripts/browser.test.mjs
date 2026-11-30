import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { preview } from 'astro'
import { chromium } from 'playwright'

const root = new URL('../', import.meta.url)

async function openPage(browser, origin, path, options) {
  const page = await browser.newPage(options)
  page.setDefaultTimeout(5000)
  const scripts = new Map()
  const errors = []
  page.on('pageerror', error => errors.push(error))
  page.on('response', response => {
    if (response.request().resourceType() === 'script') {
      scripts.set(response.url(), response)
    }
  })
  assert.equal((await page.goto(new URL(path, origin).href)).status(), 200)
  return { page, scripts, errors }
}

async function scriptSizes(scripts) {
  let raw = 0
  let gzip = 0
  for (const [url, response] of scripts) {
    assert.ok(response.ok(), url)
    const body = await response.body()
    raw += body.length
    gzip += gzipSync(body).length
    const path = new URL(url).pathname.slice(1)
    const map = JSON.parse(await readFile(new URL(`dist/${path}.map`, root), 'utf8'))
    assert.ok(map.sources.every(source => !/\/(?:vue|@vue|reka(?:-ui))\//.test(source)), path)
  }
  return { raw, gzip }
}

async function focusIs(locator) {
  await locator.and(locator.page().locator(':focus')).waitFor()
}

async function assertFloatingPaint(locator) {
  const paint = await locator.evaluate(el => {
    const css = getComputedStyle(el)
    return {
      topLayer: el.matches(':popover-open'),
      overflow: css.overflow,
      clip: css.clipPath,
      filter: css.filter,
      shadow: getComputedStyle(el, '::before').boxShadow,
      background: css.backgroundColor,
    }
  })
  assert.equal(paint.topLayer, true)
  assert.equal(paint.overflow, 'visible')
  assert.equal(paint.clip, 'none')
  assert.equal(paint.filter, 'none')
  assert.notEqual(paint.shadow, 'none')
  assert.equal(paint.background, 'rgba(0, 0, 0, 0)')
}

test('built Astro components work in Chromium', async t => {
  const server = await preview({ root: fileURLToPath(root), server: { host: '127.0.0.1', port: 0 } })
  t.after(() => server.stop())
  const address = server.server.address()
  const origin = `http://127.0.0.1:${address.port}`
  const browser = await chromium.launch()
  t.after(() => browser.close())

  await t.test('static Button uses M3 styles and links with JavaScript disabled', async () => {
    const { page, scripts } = await openPage(browser, origin, '/static/', { javaScriptEnabled: false })
    const link = page.getByRole('link', { name: 'Back to components' })
    const styles = await link.evaluate(el => {
      const css = getComputedStyle(el)
      return { height: el.getBoundingClientRect().height, color: css.backgroundColor }
    })
    assert.equal(styles.height, 40)
    assert.equal(styles.color, 'rgb(103, 80, 164)')
    assert.equal(scripts.size, 0)
    await link.click()
    assert.equal(new URL(page.url()).pathname, '/')
    await page.close()
  })

  await t.test('static Button delivers the ripple within its JavaScript budget', async () => {
    const { page, scripts, errors } = await openPage(browser, origin, '/static/')
    const link = page.getByRole('link', { name: 'Back to components' })
    await link.hover()
    await page.mouse.down()
    await link.locator('[data-slot="ripple"]').waitFor({ state: 'attached' })
    await page.mouse.move(600, 400)
    await page.mouse.up()

    const { raw, gzip } = await scriptSizes(scripts)
    t.diagnostic(`Static Button page: ${raw} B raw, ${gzip} B gzip`)
    assert.ok(gzip > 0 && gzip <= 3000, `Static Button loaded ${gzip} B gzip`)
    assert.deepEqual(errors, [])
    await page.close()
  })

  await t.test('a switch page loads only its interactive entry', async () => {
    const { page, scripts, errors } = await openPage(browser, origin, '/switch/')
    const control = page.getByRole('switch', { name: 'Email updates' })
    await control.press('Space')
    assert.equal(await control.getAttribute('aria-checked'), 'true')
    assert.equal(await page.evaluate(() => Boolean(customElements.get('ui-menu'))), false)
    assert.deepEqual(errors, [])
    const { raw, gzip } = await scriptSizes(scripts)
    t.diagnostic(`Switch page, @ui-sdk/web/switch with dependencies: ${raw} B raw, ${gzip} B gzip`)
    await page.close()
  })

  await t.test('overlays animate, handle the keyboard and restore focus', async () => {
    const { page, scripts, errors } = await openPage(browser, origin, '/')
    await page.waitForFunction(() => ['ui-menu', 'ui-select', 'ui-dialog'].every(tag => customElements.get(tag)))
    await page.evaluate(() => {
      document.addEventListener('transitionrun', event => {
        if (!event.pseudoElement && event.target.matches('ui-dialog-content, ui-dialog-backdrop, [data-menu-shadow]')) {
          const state = event.target.hasAttribute('data-open') ? 'open' : 'closed'
          const { dataset } = event.target
          dataset.transitions = [dataset.transitions, `${state}:${event.propertyName}`].filter(Boolean).join(' ')
        }
      })
    })

    const menuTrigger = page.getByRole('button', { name: 'Actions' })
    const menu = page.locator('ui-menu-content')
    await menuTrigger.press('ArrowDown')
    await menu.waitFor()
    await assertFloatingPaint(menu)
    await focusIs(page.getByRole('menuitem', { name: 'Rename' }))
    await page.keyboard.press('ArrowDown')
    const disabledItem = page.getByRole('menuitem', { name: 'Delete' })
    await focusIs(disabledItem)
    await page.keyboard.press('Enter')
    assert.ok(await menu.isVisible())
    await page.keyboard.press('ArrowDown')
    const archive = page.getByRole('menuitem', { name: 'Archive' })
    await focusIs(archive)
    await page.waitForFunction(() => document.querySelector('ui-menu-item[value="archive"]').style.getPropertyValue('--m3-menu-item-position') !== '')
    await page.keyboard.press('Escape')
    await menu.waitFor({ state: 'hidden' })
    await focusIs(menuTrigger)

    const selectTrigger = page.getByRole('combobox', { name: 'Plan' })
    const list = page.locator('ui-select-content')
    await selectTrigger.press('ArrowDown')
    await list.waitFor()
    await page.waitForFunction(() => document.querySelector('ui-select-content')?.dataset.transitions?.split(' ').includes('open:opacity'))
    await assertFloatingPaint(list)
    assert.equal(await list.evaluate(el => el.offsetWidth), 224)
    await page.keyboard.press('ArrowDown')
    await focusIs(page.getByRole('option', { name: 'Plus' }))
    await page.keyboard.press('Enter')
    await list.waitFor({ state: 'hidden' })
    assert.match(await selectTrigger.innerText(), /Plus/)
    await selectTrigger.press('ArrowDown')
    await list.waitFor()
    await page.keyboard.press('Escape')
    await list.waitFor({ state: 'hidden' })
    await focusIs(selectTrigger)

    const dialogTrigger = page.getByRole('button', { name: 'Open details' })
    const dialog = page.getByRole('dialog', { name: 'Plan details' })
    const scrim = page.locator('ui-dialog-backdrop')
    await page.evaluate(() => {
      const observer = new MutationObserver(records => {
        for (const { target } of records) {
          if (target.hasAttribute('data-starting-style')) {
            const part = target.matches('ui-dialog-content') ? '::before' : null
            target.dataset.firstOpacity = getComputedStyle(target, part).opacity
          }
        }
      })
      for (const element of document.querySelectorAll('ui-dialog-content, ui-dialog-backdrop')) {
        observer.observe(element, { attributes: true, attributeFilter: ['data-starting-style'] })
      }
    })
    await dialogTrigger.press('Enter')
    await dialog.waitFor()
    for (const layer of [dialog, scrim]) {
      assert.equal(await layer.getAttribute('data-first-opacity'), '0')
    }
    const done = dialog.getByRole('button', { name: 'Done' })
    await focusIs(done)
    await page.keyboard.press('Tab')
    await focusIs(done)
    await page.waitForFunction(() => Number(getComputedStyle(document.querySelector('ui-dialog-backdrop')).opacity) === 1)
    const panelStyle = await dialog.evaluate(el => {
      const style = getComputedStyle(el)
      return { shadow: getComputedStyle(el, '::before').boxShadow, padding: style.padding, width: el.getBoundingClientRect().width }
    })
    assert.notEqual(panelStyle.shadow, 'none')
    assert.equal(panelStyle.padding, '24px')
    assert.equal(panelStyle.width, 560)
    const scrimStyle = await scrim.evaluate(el => {
      const style = getComputedStyle(el)
      const rect = el.getBoundingClientRect()
      return { color: style.backgroundColor, fillsViewport: rect.width === innerWidth && rect.height === innerHeight }
    })
    assert.equal(scrimStyle.fillsViewport, true)
    assert.match(scrimStyle.color, /0\.32/)
    await page.keyboard.press('Escape')
    await page.locator('ui-dialog-content').waitFor({ state: 'hidden' })
    await focusIs(dialogTrigger)

    for (const [tag, enter, exit] of [
      ['ui-menu-content', 'opacity', 'visibility'],
      ['ui-select-content', 'opacity', 'visibility'],
      ['ui-dialog-content', 'transform', 'transform'],
      ['ui-dialog-backdrop', 'opacity', 'opacity'],
    ]) {
      const layer = page.locator(tag)
      const transitions = await layer.getAttribute('data-transitions')
      assert.ok(transitions?.split(' ').includes(`open:${enter}`), `${tag} enter: ${transitions}`)
      assert.ok(transitions?.split(' ').includes(`closed:${exit}`), `${tag} exit: ${transitions}`)
    }
    assert.deepEqual(errors, [])
    assert.equal(await page.locator('astro-island').count(), 0)
    const { raw, gzip } = await scriptSizes(scripts)
    t.diagnostic(`Interactive fixture, all UI SDK entries with dependencies: ${raw} B raw, ${gzip} B gzip`)
    await page.close()
  })

  await t.test('tabs, accordion and form controls expose their keyboard state', async () => {
    const { page, errors } = await openPage(browser, origin, '/')
    const tab = page.getByRole('tab', { name: 'Overview' })
    await tab.press('ArrowRight')
    const billing = page.getByRole('tab', { name: 'Billing' })
    await focusIs(billing)
    assert.equal(await billing.getAttribute('aria-selected'), 'true')
    await page.getByRole('tabpanel', { name: 'Billing' }).waitFor()
    assert.equal(await billing.evaluate(el => el.offsetHeight), 48)
    assert.ok(await page.locator('ui-tabs-indicator').evaluate(el => el.offsetWidth > 0))

    const shipping = page.getByRole('button', { name: 'Shipping' })
    const returns = page.getByRole('button', { name: 'Returns' })
    await shipping.press('Tab')
    await focusIs(returns)
    const region = page.locator('ui-accordion-panel').filter({ hasText: 'Returns close after 30 days.' })
    await region.evaluate(el => {
      el.addEventListener('transitionend', event => {
        if (event.target === el && event.propertyName === 'height') el.dataset.heightTransition = 'done'
      })
    })
    await returns.press('Enter')
    const panel = page.getByRole('region', { name: 'Returns' })
    await panel.and(page.locator('[data-height-transition="done"]')).waitFor()
    assert.equal(await returns.getAttribute('aria-expanded'), 'true')
    assert.ok(await panel.evaluate(el => el.offsetHeight > 0))
    await returns.press('Space')
    await panel.waitFor({ state: 'hidden' })
    await focusIs(returns)

    const checkbox = page.getByRole('checkbox', { name: 'Accept terms' })
    await checkbox.press('Space')
    assert.equal(await checkbox.getAttribute('aria-checked'), 'true')
    const standard = page.getByRole('radio', { name: 'Standard' })
    await standard.press('ArrowDown')
    const express = page.getByRole('radio', { name: 'Express' })
    await focusIs(express)
    assert.equal(await express.getAttribute('aria-checked'), 'true')
    assert.ok(await express.evaluate(el => getComputedStyle(el).display === 'grid'))

    const popover = page.getByRole('button', { name: 'More information' })
    await popover.press('Enter')
    const info = page.getByRole('dialog', { name: 'More information' })
    await info.waitFor()
    await assertFloatingPaint(info)
    await page.keyboard.press('Escape')
    await page.locator('ui-popover-content').waitFor({ state: 'hidden' })
    await focusIs(popover)

    const help = page.getByRole('button', { name: 'Help' })
    await help.focus()
    const tooltip = page.getByRole('tooltip')
    await tooltip.waitFor()
    await assertFloatingPaint(tooltip)
    assert.ok(await help.evaluate(el => el.offsetHeight === 40))
    assert.deepEqual(errors, [])
    await page.close()
  })
})
