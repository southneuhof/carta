import '@ui-sdk/web/checkbox'
import { check, checkboxCheckMask, checkboxDash, checkboxDashMask } from '@southneuhof/loom-m3-core/icons'
import { boolAttr, createIcon, defineElement, dispatch, nextId, reflectBool, reflectStr, setAttributes, slotPart } from '../internal/dom.js'
import type { Slots } from '../internal/dom.js'
import { LoomFormToggle } from '../internal/labeled-control.js'

type Checked = boolean | 'indeterminate'

export class LoomCheckboxElement extends LoomFormToggle {
  static override observedAttributes = [...LoomFormToggle.observedAttributes, 'checked', 'indeterminate', 'error', 'aria-invalid']
  protected readonly control = this.ownerDocument.createElement('ui-checkbox')

  get checked(): Checked { return this.indeterminate ? 'indeterminate' : boolAttr(this, 'checked') }
  set checked(value: Checked) {
    reflectStr(this, 'checked', value === 'indeterminate' ? value : value ? '' : undefined)
    reflectBool(this, 'indeterminate', false)
  }

  get indeterminate() {
    const value = this.getAttribute('checked')
    return value === 'indeterminate' || value === 'mixed' || boolAttr(this, 'indeterminate')
  }
  set indeterminate(value: boolean) {
    const checked = this.getAttribute('checked')
    if (!value && (checked === 'indeterminate' || checked === 'mixed')) this.checked = false
    else reflectBool(this, 'indeterminate', value)
  }
  get error() { return boolAttr(this, 'error') }
  set error(value: boolean) { reflectBool(this, 'error', value) }

  protected setup(slots: Slots) {
    const doc = this.ownerDocument
    const indicator = slotPart(doc, 'span', 'checkbox-indicator', slots.named.get('indicator') ?? [
      checkboxGlyph(doc, 'check', check, checkboxCheckMask),
      checkboxGlyph(doc, 'dash', checkboxDash, checkboxDashMask),
    ])
    this.control.append(slotPart(doc, 'span', 'checkbox-box', [indicator], { 'aria-hidden': true }))
    reflectStr(this.control, 'default-checked', String(this.checked))
    this.syncForm()
    this.setupLabel(slots, 'checkbox')
  }

  protected sync(signal: AbortSignal) {
    this.syncLabel()
    this.syncForm()
    setAttributes(this.control, { 'data-invalid': this.error ? '' : undefined, 'aria-invalid': this.error ? true : this.ariaInvalid })
    if (this.control.checked !== this.checked) this.control.checked = this.checked
    this.control.addEventListener('checkedchange', event => {
      const checked = event.detail.value
      queueMicrotask(() => {
        if (!this.isConnected || event.defaultPrevented || this.control.checked !== checked) return
        this.checked = checked
        dispatch(this, 'checkedchange', { checked })
      })
    }, { signal })
    this.control.addEventListener('keydown', event => {
      if (event.key === 'Enter') event.preventDefault()
    }, { capture: true, signal })
  }
}

function checkboxGlyph(
  doc: Document, kind: 'check' | 'dash', icon: typeof check | typeof checkboxDash,
  stroke: typeof checkboxCheckMask | typeof checkboxDashMask,
) {
  const slot = `checkbox-${kind}`
  const id = nextId(slot)
  const svg = createIcon(icon, { 'data-slot': slot }, doc)
  const mask = doc.createElementNS(svg.namespaceURI, 'mask')
  const strokePath = doc.createElementNS(svg.namespaceURI, 'path')
  const glyph = svg.firstElementChild
  setAttributes(mask, { id, 'data-slot': `${slot}-mask` })
  setAttributes(strokePath, { 'data-slot': `${slot}-stroke`, ...stroke })
  if (glyph) setAttributes(glyph, { 'data-slot': `${slot}-glyph`, mask: `url(#${id})` })
  mask.append(strokePath)
  svg.prepend(mask)
  return svg
}

export function defineCheckbox() { defineElement('loom-checkbox', LoomCheckboxElement) }

declare global {
  interface HTMLElementTagNameMap {
    'loom-checkbox': LoomCheckboxElement
  }
}
