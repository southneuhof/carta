import { afterEach, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import core from '@southneuhof/loom-m3-core/styles/core.css?inline'
import { defineTextField } from '../components/text-field.js'
import web from '../styles.css?inline'

const sheet = document.createElement('style')

afterEach(() => {
  document.body.replaceChildren()
  sheet.remove()
})

function element(id: string) {
  const result = document.getElementById(id)
  if (!result) throw new Error(`Missing element ${id}`)
  return result
}

function style(id: string, pseudo?: string) {
  return getComputedStyle(element(id), pseudo)
}

it('renders a text field value set before registration', () => {
  const field = document.createElement('loom-text-field')
  expect(customElements.get('loom-text-field')).toBeUndefined()
  field.setAttribute('value', 'initial')
  field.value = 'pre-upgrade'
  document.body.append(field)

  defineTextField()

  expect(field.querySelector('input')?.value).toBe('pre-upgrade')
  field.value = 'updated'
  expect(field.querySelector('input')?.value).toBe('updated')
})

it('hides picker labels and closed Web surfaces without Tailwind', async () => {
  sheet.textContent = web + core
  document.head.append(sheet)
  document.body.innerHTML = `
    <label id="hour-label" class="sr-only" for="hour">Hour</label>
    <input id="hour" data-slot="time-picker-hour-input" inputmode="numeric">
    <ui-menu-content id="menu" data-slot="menu-content" hidden>Actions</ui-menu-content>
    <ui-dialog-content id="dialog" data-slot="dialog-content" hidden>Confirm</ui-dialog-content>
    <loom-snackbar id="snackbar" data-slot="snackbar" hidden>Saved</loom-snackbar>
    <loom-time-picker><div id="entry" data-time-entry data-slot="time-picker-pair" hidden>Time</div></loom-time-picker>
  `

  expect.soft(element('hour-label').getBoundingClientRect()).toMatchObject({ width: 1, height: 1 })
  expect.soft(style('hour-label')).toMatchObject({ position: 'absolute', clipPath: 'inset(50%)' })
  await expect.element(page.getByRole('textbox', { name: 'Hour' })).toBeVisible()

  for (const [id, display] of [['menu', 'flex'], ['dialog', 'flex'], ['snackbar', 'flex'], ['entry', 'grid']]) {
    expect.soft(style(id).display, id).toBe('none')
    element(id).hidden = false
    expect.soft(style(id).display, id).toBe(display)
  }
})

it.each(['Core', 'Web'])('styles SDK submenu edges, calendar ranges, and dialog close controls with %s CSS first', first => {
  sheet.textContent = first === 'Core' ? core + web : web + core
  document.head.append(sheet)
  document.body.innerHTML = `
    <div>
      <ui-menu-sub data-loom-menu-sub>
        <ui-menu-sub-trigger id="submenu" data-slot="menu-sub-trigger">More</ui-menu-sub-trigger>
      </ui-menu-sub>
      <ui-menu-item id="middle" data-slot="menu-item">Middle</ui-menu-item>
      <ui-menu-item id="last" data-slot="menu-item">End</ui-menu-item>
    </div>
    <ui-calendar-grid data-slot="date-picker-grid">
      <div id="row" role="row">
        <ui-calendar-day id="range" data-slot="date-picker-cell" data-range-middle>12</ui-calendar-day>
      </div>
    </ui-calendar-grid>
    <ui-dialog-content data-slot="dialog-content" data-show-close>
      <div data-slot="dialog-header">Details</div>
      <ui-dialog-close><button id="close" data-dialog-dismiss>Close</button></ui-dialog-close>
    </ui-dialog-content>
  `

  expect(style('submenu')).toMatchObject({ borderTopLeftRadius: '12px', borderBottomLeftRadius: '4px' })
  expect(style('middle')).toMatchObject({ borderTopLeftRadius: '4px', borderBottomLeftRadius: '4px' })
  expect(style('last')).toMatchObject({ borderTopLeftRadius: '4px', borderBottomLeftRadius: '12px' })
  expect(style('row').display).toBe('grid')
  expect(style('range')).toMatchObject({ maxWidth: 'none', borderRadius: '0px' })
  expect(style('close')).toMatchObject({ position: 'absolute', insetBlockStart: '16px', insetInlineEnd: '16px' })
})
