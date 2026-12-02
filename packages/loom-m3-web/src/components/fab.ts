import type { FabColor, FabSize } from '@southneuhof/loom-m3-core'
import { handleAction, LoomActionElement } from '../internal/action.js'
import { boolAttr, defineElement, enumAttr, optionalPart, reflectBool, reflectStr } from '../internal/dom.js'
import type { Slots } from '../internal/dom.js'

const sizes: readonly FabSize[] = ['sm', 'md', 'lg']
const colors: readonly FabColor[] = ['primary', 'secondary', 'tertiary', 'surface', 'solid-primary', 'solid-secondary', 'solid-tertiary']

export class LoomFabElement extends LoomActionElement {
  static override observedAttributes = [...LoomActionElement.observedAttributes, 'size', 'color', 'extended', 'lowered']

  get size() { return enumAttr(this, 'size', sizes, 'sm') }
  set size(value: FabSize) { reflectStr(this, 'size', value) }
  get color() { return enumAttr(this, 'color', colors, 'primary') }
  set color(value: FabColor) { reflectStr(this, 'color', value) }
  get extended() { return boolAttr(this, 'extended') }
  set extended(value: boolean) { reflectBool(this, 'extended', value) }
  get lowered() { return boolAttr(this, 'lowered') }
  set lowered(value: boolean) { reflectBool(this, 'lowered', value) }

  protected setup(slots: Slots) {
    const doc = this.ownerDocument
    this.setupAction('fab', [
      ...optionalPart(doc, 'span', 'fab-icon', slots.named.get('icon'), { 'aria-hidden': true }),
      ...optionalPart(doc, 'span', 'fab-label', slots.default),
    ])
  }

  protected sync(signal: AbortSignal) {
    const control = this.action?.sync(this.actionOptions, {
      'aria-label': this.ariaLabel,
      'data-size': this.size,
      'data-color': this.color,
      'data-extended': this.extended ? '' : undefined,
      'data-lowered': this.lowered ? '' : undefined,
    })
    if (control) handleAction(control, this.disabled, signal)
  }
}

export function defineFab() {
  defineElement('loom-fab', LoomFabElement)
}

declare global {
  interface HTMLElementTagNameMap {
    'loom-fab': LoomFabElement
  }
}
