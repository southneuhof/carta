import type { ButtonVariant } from '@southneuhof/loom-m3-core'
import { LoomToggleAction } from '../internal/action.js'
import { defineElement, enumAttr, optionalPart, reflectStr } from '../internal/dom.js'
import type { Slots } from '../internal/dom.js'

const variants: readonly ButtonVariant[] = ['elevated', 'filled', 'tonal', 'outlined', 'text']

export class LoomButtonElement extends LoomToggleAction {
  get variant() { return enumAttr(this, 'variant', variants, 'filled') }
  set variant(value: ButtonVariant) { reflectStr(this, 'variant', value) }

  protected get actionSlot() { return 'button' }
  protected get appearance() { return { 'data-variant': this.variant } }

  protected content(slots: Slots) {
    const doc = this.ownerDocument
    const icon = 'button-icon'
    const hidden = { 'aria-hidden': true }
    return [
      ...optionalPart(doc, 'span', icon, slots.named.get('leading'), hidden),
      ...slots.default,
      ...optionalPart(doc, 'span', icon, slots.named.get('trailing'), hidden),
    ]
  }
}

export function defineButton() {
  defineElement('loom-button', LoomButtonElement)
}

declare global {
  interface HTMLElementTagNameMap {
    'loom-button': LoomButtonElement
  }
}
