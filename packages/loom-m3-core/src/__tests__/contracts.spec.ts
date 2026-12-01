import { describe, expect, it } from 'vitest'
import {
  MENU_SIDE_OFFSET, POPOVER_SIDE_OFFSET, SELECT_SIDE_OFFSET, SUBMENU_SIDE_OFFSET, TOOLTIP_SIDE_OFFSET,
  formatFieldCounter, resolveActionAttributes, resolveBadgeState, resolveFieldState, resolveMenuSurface,
  resolveSheetDefaults, resolveToggleAttributes,
} from '../contracts'

describe('action contracts', () => {
  it('keeps a disabled action recognizable as a link and removes navigation', () => {
    const enabled = resolveActionAttributes({ defaultTag: 'div', href: '/report' })
    expect(enabled.tag).toBe('a')
    expect(enabled.attributes.href).toBe('/report')

    const disabled = resolveActionAttributes({ defaultTag: 'div', href: '/report', disabled: true })
    expect(disabled.tag).toBe('a')
    expect(disabled.attributes).toMatchObject({
      href: undefined, disabled: undefined, type: undefined, role: 'link', 'aria-disabled': true, 'data-disabled': '',
    })
  })

  it('honors an explicit native button even when a destination is present', () => {
    const button = resolveActionAttributes({ as: 'button', href: '/report', type: 'submit', disabled: true, tone: 'error' })
    expect(button.tag).toBe('button')
    expect(button.attributes).toMatchObject({
      href: undefined, type: 'submit', disabled: true, 'aria-disabled': undefined, 'data-tone': 'error',
    })

    const other = resolveActionAttributes({ as: 'span', role: 'menuitem', disabled: true, tone: 'default' })
    expect(other.attributes).toMatchObject({ role: 'menuitem', disabled: undefined, 'aria-disabled': true, 'data-tone': undefined })
  })

  it('serializes string and boolean selections and calculates the next state', () => {
    const unselected = resolveToggleAttributes({ toggle: true, selected: 'false', ariaPressed: 'true' })
    expect(unselected.attributes).toEqual({ 'aria-pressed': false, 'data-selected': 'false', 'data-toggle': '' })
    expect(unselected.nextSelected).toBe(true)

    const selected = resolveToggleAttributes({ toggle: true, selected: true })
    expect(selected.attributes).toEqual({ 'aria-pressed': true, 'data-selected': 'true', 'data-toggle': '' })
    expect(selected.nextSelected).toBe(false)
  })

  it('preserves a caller-provided pressed state on a link without enabling the native toggle', () => {
    const { attributes } = resolveActionAttributes({ href: '/report', toggle: true, ariaPressed: 'mixed' })
    expect(attributes).toMatchObject({ 'aria-pressed': 'mixed', 'data-selected': 'false', 'data-toggle': undefined })
    expect(resolveActionAttributes({}).attributes['aria-pressed']).toBeUndefined()
  })
})

describe('field contracts', () => {
  it.each([false, 'false'])('keeps explicit aria-invalid=%s valid', ariaInvalid => {
    const field = resolveFieldState({ ariaInvalid, supportingText: 'Use your ID', supportingId: 'hint', ariaDescribedBy: ' help format ' })
    expect(field).toMatchObject({ invalid: false, ariaInvalid: false, supporting: 'Use your ID', describedBy: 'help format hint' })
  })

  it('uses the error message over the hint and adds the live validation description', () => {
    const field = resolveFieldState({
      errorText: 'Enter a valid date', supportingText: 'YYYY-MM-DD', supportingId: 'date-hint',
      ariaInvalid: 'false', ariaDescribedBy: 'date-format', descriptionId: 'date-status',
    })
    expect(field).toMatchObject({
      invalid: true, ariaInvalid: true, supporting: 'Enter a valid date', describedBy: 'date-format date-hint date-status',
    })
  })

  it('preserves the ARIA invalid token and skips the ID of absent supporting text', () => {
    expect(resolveFieldState({ ariaInvalid: 'spelling', supportingId: 'absent' })).toMatchObject({
      invalid: true, ariaInvalid: 'spelling', describedBy: undefined,
    })
    expect(resolveFieldState({ ariaInvalid: 'no' }).invalid).toBe(false)
  })

  it('floats when the control is focused or has visible content', () => {
    expect(resolveFieldState({ value: '', placeholder: '' }).floated).toBe(false)
    for (const props of [{ focused: true }, { value: '0' }, { placeholder: 'ID' }, { prefix: '$' }]) {
      expect(resolveFieldState(props).floated).toBe(true)
    }
  })

  it('reports actual length even when it exceeds the limit or the limit is zero', () => {
    expect(formatFieldCounter(12, 10)).toBe('12 / 10')
    expect(formatFieldCounter(0, 0)).toBe('0 / 0')
    expect(formatFieldCounter(3, 8, '/')).toBe('3/8')
  })
})

describe('badge contracts', () => {
  it('suppresses zero unless requested and caps counts above the display limit', () => {
    expect(resolveBadgeState({ count: 0 })).toEqual({ kind: 'hidden' })
    expect(resolveBadgeState({ count: 0, showZero: true })).toEqual({ kind: 'count', text: '0' })
    expect(resolveBadgeState({ count: 999 })).toEqual({ kind: 'count', text: '999' })
    expect(resolveBadgeState({ count: 1000 })).toEqual({ kind: 'count', text: '999+' })
    expect(resolveBadgeState({ count: 10, max: 9 })).toEqual({ kind: 'count', text: '9+' })
  })

  it('gives the dot precedence over all text and prefers an explicit label to the slot or count', () => {
    expect(resolveBadgeState({ dot: true, label: 'New', hasContent: true, count: 8 })).toEqual({ kind: 'dot' })
    expect(resolveBadgeState({ label: '', hasContent: true, count: 8 })).toEqual({ kind: 'label', text: '' })
    expect(resolveBadgeState({ hasContent: true, count: 0 })).toEqual({ kind: 'slot' })
  })
})

describe('overlay contracts', () => {
  it('keeps the grouped layout when a menu uses vibrant colors', () => {
    expect(resolveMenuSurface('grouped', true)).toBe('grouped-vibrant')
    expect(resolveMenuSurface('grouped')).toBe('grouped')
    expect(resolveMenuSurface('standard', true)).toBe('vibrant')
    expect(resolveMenuSurface('standard', false)).toBe('standard')
  })

  it('uses handles on bottom sheets and honors close button and bottom-handle overrides', () => {
    expect(resolveSheetDefaults('bottom')).toEqual({ showDragHandle: true, showCloseButton: false })
    expect(resolveSheetDefaults('right')).toEqual({ showDragHandle: false, showCloseButton: true })
    expect(resolveSheetDefaults('bottom', false, true)).toEqual({ showDragHandle: false, showCloseButton: true })
    expect(resolveSheetDefaults('left', true, false)).toEqual({ showDragHandle: false, showCloseButton: false })
  })

  it('uses the specified gap for each overlay family', () => {
    expect({
      menu: MENU_SIDE_OFFSET, submenu: SUBMENU_SIDE_OFFSET, tooltip: TOOLTIP_SIDE_OFFSET,
      popover: POPOVER_SIDE_OFFSET, select: SELECT_SIDE_OFFSET,
    }).toEqual({ menu: 0, submenu: 2, tooltip: 6, popover: 4, select: 4 })
  })
})
