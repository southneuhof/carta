import { resolveBadgeState } from '@southneuhof/loom-m3-core/contracts'
import { boolAttr, defineElement, LoomElement, numAttr, reflectBool, reflectStr, strAttr } from '../internal/dom.js'
import type { Slots } from '../internal/dom.js'

export class LoomBadgeElement extends LoomElement {
  static override observedAttributes = ['count', 'max', 'label', 'show-zero', 'dot']
  #fallback?: DocumentFragment
  #content: Node[] = []
  #text?: Text

  get count() { return numAttr(this, 'count') }
  set count(value: number | undefined) { reflectStr(this, 'count', value) }
  get max() { return numAttr(this, 'max') ?? 999 }
  set max(value: number) { reflectStr(this, 'max', value) }
  get label() { return strAttr(this, 'label') }
  set label(value: string | undefined) { reflectStr(this, 'label', value) }
  get showZero() { return boolAttr(this, 'show-zero') }
  set showZero(value: boolean) { reflectBool(this, 'show-zero', value) }
  get dot() { return boolAttr(this, 'dot') }
  set dot(value: boolean) { reflectBool(this, 'dot', value) }

  protected setup(slots: Slots) {
    this.dataset.slot = 'badge'
    this.#content = slots.default
    this.#fallback = this.ownerDocument.createDocumentFragment()
    this.#text = this.ownerDocument.createTextNode('')
    this.append(this.#text)
  }

  protected sync() {
    if (!this.#text || !this.#fallback) return
    const badge = resolveBadgeState({
      count: this.count, max: this.max, label: this.label, showZero: this.showZero, dot: this.dot,
      hasContent: this.#content.some(node => node.nodeType === Node.ELEMENT_NODE || Boolean(node.textContent?.trim())),
    })
    this.hidden = badge.kind === 'hidden'
    this.dataset.variant = badge.kind === 'dot' ? 'small' : 'large'
    this.#text.data = badge.kind === 'label' || badge.kind === 'count' ? badge.text : ''

    if (badge.kind === 'slot') this.append(this.#fallback)
    else if (this.#content.some(node => node.parentNode === this)) this.#fallback.append(...this.#content)
  }
}

export function defineBadge() {
  defineElement('loom-badge', LoomBadgeElement)
}

declare global {
  interface HTMLElementTagNameMap {
    'loom-badge': LoomBadgeElement
  }
}
