import { expect, it } from 'vitest'
import communication from '@southneuhof/loom-m3-core/styles/components/communication.css?inline'
import stylesheet from './tailwind.browser.css?inline'

it('keeps component styles between Preflight and utilities when communication CSS loads first', async () => {
  const firstSheet = document.createElement('style')
  firstSheet.textContent = communication
  const sheet = document.createElement('style')
  sheet.textContent = stylesheet
  document.head.prepend(firstSheet)
  document.head.append(sheet)
  const button = document.createElement('button')
  button.dataset.slot = 'button'
  button.dataset.variant = 'filled'
  const outline = document.createElement('fieldset')
  outline.dataset.slot = 'text-field-outline'
  const menu = document.createElement('div')
  menu.dataset.slot = 'menu-content'
  document.body.append(button, outline, menu)

  try {
    const buttonStyle = getComputedStyle(button)
    const menuStyle = getComputedStyle(menu)
    expect(buttonStyle.backgroundColor).toBe('rgb(103, 80, 164)')
    expect(buttonStyle.color).toBe('rgb(255, 255, 255)')
    expect(buttonStyle.paddingInline).toBe('16px')
    expect(buttonStyle.borderTopLeftRadius).toBe('20px')
    expect(getComputedStyle(outline).borderTop).toBe('1px solid rgb(121, 116, 126)')
    expect(menuStyle.minWidth).toBe('176px')
    expect(menuStyle.padding).toBe('4px')

    button.classList.add('bg-error', 'rounded-none')
    menu.classList.add('min-w-64', 'p-8')
    await expect.poll(() => buttonStyle.backgroundColor).toBe('rgb(179, 38, 30)')
    expect(buttonStyle.borderTopLeftRadius).toBe('0px')
    expect(menuStyle.minWidth).toBe('256px')
    expect(menuStyle.padding).toBe('32px')
  } finally {
    button.remove()
    outline.remove()
    menu.remove()
    sheet.remove()
    firstSheet.remove()
  }
})
