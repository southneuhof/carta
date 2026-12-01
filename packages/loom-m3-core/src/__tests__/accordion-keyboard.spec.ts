import { afterEach, expect, it } from 'vitest'
import { handleAccordionKeydown } from '../dom/accordion-keyboard'

function accordion(options: Parameters<typeof handleAccordionKeydown>[2]) {
  const root = document.createElement('div')
  root.dataset.slot = 'accordion'
  root.innerHTML = `
    <button id="first" data-slot="accordion-trigger" aria-expanded="true" aria-disabled="true"><span>First</span></button>
    <button id="disabled" data-slot="accordion-trigger" disabled>Disabled</button>
    <button data-slot="accordion-trigger" aria-disabled="true">ARIA disabled</button>
    <div data-slot="accordion">
      <button id="nested" data-slot="accordion-trigger">Nested</button>
    </div>
    <button id="last" data-slot="accordion-trigger">Last</button>
  `
  document.body.append(root)
  root.addEventListener('keydown', event => handleAccordionKeydown(event, root, options))
  function press(selector: string, key: string, modifiers?: KeyboardEventInit) {
    const target = root.querySelector<HTMLElement>(selector)
    if (!target) throw new Error(`Missing accordion target ${selector}`)
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...modifiers })
    target.dispatchEvent(event)
    return event.defaultPrevented
  }
  return { root, press }
}

afterEach(() => document.body.replaceChildren())

it('moves focus vertically, skipping disabled triggers and nested roots, and wraps', () => {
  const { press } = accordion({ orientation: 'vertical' })
  expect(press('#first span', 'ArrowDown')).toBe(true)
  expect(document.activeElement?.id).toBe('last')
  expect(press('#last', 'ArrowDown')).toBe(true)
  expect(document.activeElement?.id).toBe('first')
  expect(press('#first', 'ArrowUp')).toBe(true)
  expect(document.activeElement?.id).toBe('last')
  expect(press('#last', 'Home')).toBe(true)
  expect(document.activeElement?.id).toBe('first')
  expect(press('#first', 'End')).toBe(true)
  expect(document.activeElement?.id).toBe('last')
})

it('leaves nested, disabled, modified and perpendicular events alone', () => {
  const { press, root } = accordion({ orientation: 'vertical' })
  root.querySelector<HTMLElement>('#nested')?.focus()
  expect(press('#nested', 'ArrowDown')).toBe(false)
  expect(document.activeElement?.id).toBe('nested')
  expect(press('#disabled', 'Home')).toBe(false)
  expect(press('#first', 'ArrowDown', { ctrlKey: true })).toBe(false)
  expect(press('#first', 'ArrowRight')).toBe(false)
  expect(document.activeElement?.id).toBe('nested')
})

it('moves horizontally in visual order for LTR and RTL', () => {
  const ltr = accordion({ orientation: 'horizontal' })
  expect(ltr.press('#first', 'ArrowRight')).toBe(true)
  expect(ltr.root.contains(document.activeElement)).toBe(true)
  expect(document.activeElement?.id).toBe('last')

  const rtl = accordion({ orientation: 'horizontal', wrap: false })
  rtl.root.style.direction = 'rtl'
  expect(rtl.press('#first', 'ArrowRight')).toBe(false)
  expect(rtl.press('#first', 'ArrowLeft')).toBe(true)
  expect(rtl.root.contains(document.activeElement)).toBe(true)
  expect(document.activeElement?.id).toBe('last')
  expect(rtl.press('#last', 'ArrowLeft')).toBe(false)
  expect(rtl.press('#last', 'ArrowRight')).toBe(true)
  expect(document.activeElement?.id).toBe('first')
})
