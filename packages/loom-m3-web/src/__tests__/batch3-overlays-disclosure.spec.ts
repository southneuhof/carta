import { afterEach, expect, it } from 'vitest'
import { defineSheet } from '../components/sheet.js'
import { defineSheetContent } from '../sheet-content.js'

defineSheetContent()
defineSheet()

afterEach(() => document.body.replaceChildren())

it('keeps the pre-rendered Astro sheet surface and guards only the configured dismiss reasons', () => {
  document.body.innerHTML = `
    <loom-sdk-slots>
      <ui-dialog data-loom-slot="sheet">
        <ui-dialog-content data-loom-slot="sheet-content" aria-label="Settings" hidden>
          <loom-sheet-content data-close-escape="false" data-close-outside="true"><p>Existing content</p></loom-sheet-content>
        </ui-dialog-content>
      </ui-dialog>
    </loom-sdk-slots>`
  const root = document.querySelector('ui-dialog')
  const guard = document.querySelector('loom-sheet-content')
  expect(guard?.parentElement?.localName).toBe('ui-dialog-content')
  expect(guard?.querySelector('ui-dialog-content, ui-dialog-backdrop')).toBeNull()
  expect(guard?.textContent).toBe('Existing content')

  function allowed(reason: string) {
    return root?.dispatchEvent(new CustomEvent('openchange', { cancelable: true, detail: { reason, value: false } }))
  }

  expect(allowed('escape-key')).toBe(false)
  expect(allowed('outside-press')).toBe(true)
  guard?.setAttribute('data-close-outside', 'false')
  expect(allowed('outside-press')).toBe(false)
  expect(allowed('close-press')).toBe(true)
})

it('keeps a custom close icon across sheet side changes and lets an explicit flag override the default', () => {
  document.body.innerHTML = `
    <loom-sheet>
      <loom-sheet-content side="right">
        <loom-sheet-title>Settings</loom-sheet-title>
        <span slot="close-icon" id="custom-close">×</span>
      </loom-sheet-content>
    </loom-sheet>`
  const content = document.querySelector('loom-sheet-content')
  if (!content) throw new Error('Missing sheet content')
  const icon = content.querySelector('#custom-close')
  expect(icon?.closest('button')?.getAttribute('aria-label')).toBe('Close')
  content.side = 'bottom'
  expect(content.querySelector('#custom-close')).toBeNull()
  content.showClose = true
  expect(content.querySelector('#custom-close')).toBe(icon)
  expect(content.querySelector('[data-slot="sheet-handle"]')?.getAttribute('aria-hidden')).toBe('true')
})
