import { handleAction, LoomActionElement } from './action.js'
import { boolAttr, reflectBool, slotPart } from './dom.js'
import type { Slots } from './dom.js'

export abstract class LoomNavigationItem extends LoomActionElement {
  static override observedAttributes = [...LoomActionElement.observedAttributes, 'active']
  protected abstract readonly itemSlot: 'navigation-bar-item' | 'navigation-rail-item'
  protected indicator!: HTMLElement
  protected badge?: HTMLElement
  #icon: Element[] = []
  #activeIcon?: Element[]

  protected setup(slots: Slots) {
    const doc = this.ownerDocument
    this.#icon = slots.named.get('icon') ?? []
    this.#activeIcon = slots.named.get('active-icon')
    const badge = slots.named.get('badge')
    if (badge) this.badge = slotPart(doc, 'span', `${this.itemSlot}-badge`, badge, { 'aria-hidden': true })
    this.indicator = slotPart(doc, 'span', `${this.itemSlot}-indicator`, [], { 'aria-hidden': true })
    const label = slotPart(doc, 'span', `${this.itemSlot}-label`, slots.default)
    this.setupAction(this.itemSlot, [this.indicator, label])
    if (this.badge) this.indicator.append(this.badge)
  }

  get active() { return boolAttr(this, 'active') }
  set active(value: boolean) { reflectBool(this, 'active', value) }

  protected sync(signal: AbortSignal) {
    const options = {
      'aria-label': this.ariaLabel,
      'aria-current': this.active ? 'page' : undefined,
      'data-active': this.active ? '' : undefined,
    }
    const control = this.action?.sync(this.actionOptions, options)
    if (!control) return
    for (const icon of [...this.#icon, ...this.#activeIcon ?? []]) {
      if (icon.parentNode === this.indicator) icon.remove()
    }
    this.indicator.prepend(...(this.active && this.#activeIcon ? this.#activeIcon : this.#icon))
    handleAction(control, this.disabled, signal)
  }
}
