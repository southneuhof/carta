import { expect, it, onTestFinished } from 'vitest'
import { page } from 'vitest/browser'
import core from '@southneuhof/loom-m3-core/styles/core.css?inline'
import web from '../styles.css?inline'
import stylesheet from './tailwind.browser.css?inline'

it('keeps open SDK dialogs and selects styled when Core loads first', async () => {
  const { innerWidth, innerHeight } = window
  onTestFinished(() => page.viewport(innerWidth, innerHeight))
  await page.viewport(1024, 768)
  const firstSheet = document.createElement('style')
  firstSheet.textContent = core
  document.head.prepend(firstSheet)
  const nonce = document.createElement('meta')
  nonce.setAttribute('property', 'csp-nonce')
  document.head.append(nonce)
  const sheet = document.createElement('style')
  sheet.textContent = web + stylesheet
  const fixture = document.createElement('div')
  fixture.innerHTML = `
    <ui-dialog>
      <ui-dialog-trigger><button type="button">Open dialog</button></ui-dialog-trigger>
      <ui-dialog-content data-slot="dialog-content" aria-label="Confirm" hidden>Confirm</ui-dialog-content>
    </ui-dialog>
    <ui-select>
      <ui-select-trigger><button type="button">Choose a plan</button></ui-select-trigger>
      <ui-select-content data-slot="select-content" data-menu-shadow hidden>
        <div data-menu-reveal>
          <div data-slot="select-viewport" data-menu-surface>
            <ui-select-group data-slot="select-group">
              <ui-select-item value="starter">Starter</ui-select-item>
            </ui-select-group>
          </div>
        </div>
      </ui-select-content>
    </ui-select>
  `

  try {
    await import('@ui-sdk/web/dialog')
    await import('@ui-sdk/web/select')
    document.head.append(sheet)
    document.body.append(fixture)
    const dialog = fixture.querySelector('ui-dialog')
    const panel = fixture.querySelector<HTMLElement>('ui-dialog-content')
    const select = fixture.querySelector('ui-select')
    const list = fixture.querySelector<HTMLElement>('[data-menu-surface]')
    const group = fixture.querySelector('ui-select-group')
    if (!dialog || !panel || !select || !list || !group) throw new Error('Missing picker or dialog fixture')

    dialog.api.setOpen(true)
    await expect.poll(() => panel.getBoundingClientRect().width).toBe(560)
    expect(getComputedStyle(panel).borderTopLeftRadius).toBe('28px')
    panel.classList.add('rounded-none', 'grid')
    expect(getComputedStyle(panel)).toMatchObject({ borderTopLeftRadius: '0px', display: 'grid' })
    dialog.api.setOpen(false)

    select.api.setOpen(true)
    await expect.poll(() => list.getBoundingClientRect().height).toBeGreaterThan(0)
    expect(getComputedStyle(list).borderTopLeftRadius).toBe('16px')
    expect(getComputedStyle(group).display).toBe('flex')
    list.classList.add('rounded-none', 'block')
    expect(getComputedStyle(list)).toMatchObject({ borderTopLeftRadius: '0px', display: 'block' })
  } finally {
    fixture.remove()
    sheet.remove()
    nonce.remove()
    firstSheet.remove()
  }
})

it('lets Tailwind set display on Web wrappers and empty picker validation messages', () => {
  const webSheet = document.createElement('style')
  webSheet.textContent = web
  const sheet = document.createElement('style')
  sheet.textContent = stylesheet
  document.head.append(webSheet, sheet)
  const wrapper = document.createElement('loom-sdk-slots')
  wrapper.innerHTML = '<loom-date-picker><p data-date-validation></p></loom-date-picker>'
  document.body.append(wrapper)

  try {
    const validation = wrapper.querySelector('[data-date-validation]')
    if (!validation) throw new Error('Missing date validation')
    expect(getComputedStyle(wrapper).display).toBe('contents')
    expect(getComputedStyle(validation).display).toBe('none')
    wrapper.classList.add('block')
    validation.classList.add('grid')
    expect.soft(getComputedStyle(wrapper).display).toBe('block')
    expect(getComputedStyle(validation).display).toBe('grid')
  } finally {
    wrapper.remove()
    sheet.remove()
    webSheet.remove()
  }
})
