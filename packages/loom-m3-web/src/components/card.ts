import type { CardVariant } from '@southneuhof/loom-m3-core'
import { defineElement, enumAttr, optionalPart, reflectStr, slotPart } from '../internal/dom.js'
import type { Slots } from '../internal/dom.js'
import { LoomSurfaceElement } from '../internal/surface.js'

const variants: readonly CardVariant[] = ['elevated', 'filled', 'outlined']

export class LoomCardElement extends LoomSurfaceElement {
  static override observedAttributes = [...LoomSurfaceElement.observedAttributes, 'variant']

  get variant() { return enumAttr(this, 'variant', variants, 'elevated') }
  set variant(value: CardVariant) { reflectStr(this, 'variant', value) }

  protected setup(slots: Slots) {
    const doc = this.ownerDocument
    this.setupSurface('card', [
      ...optionalPart(doc, 'div', 'card-header', slots.named.get('header')),
      slotPart(doc, 'div', 'card-content', slots.default),
      ...optionalPart(doc, 'div', 'card-footer', slots.named.get('footer')),
    ])
  }

  protected sync(signal: AbortSignal) {
    this.syncSurface(signal, { 'data-variant': this.variant })
  }
}

export function defineCard() {
  defineElement('loom-card', LoomCardElement)
}

declare global {
  interface HTMLElementTagNameMap {
    'loom-card': LoomCardElement
  }
}
