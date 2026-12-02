import { defineElement, enumAttr, LoomElement, reflectStr, setAttributes, slotPart } from '../internal/dom.js'
import type { Slots } from '../internal/dom.js'
import { LoomNavigationItem } from '../internal/navigation-item.js'

type ItemLayout = 'vertical' | 'horizontal-medium'

export class LoomNavigationBarElement extends LoomElement {
  static override observedAttributes = ['item-layout', 'aria-label']
  #nav!: HTMLElement

  get itemLayout() { return enumAttr(this, 'item-layout', ['vertical', 'horizontal-medium'], 'vertical') }
  set itemLayout(value: ItemLayout) { reflectStr(this, 'item-layout', value) }

  protected setup(slots: Slots) {
    this.#nav = slotPart(this.ownerDocument, 'nav', 'navigation-bar', slots.default)
    this.replaceChildren(this.#nav)
  }

  protected sync() {
    setAttributes(this.#nav, { 'data-item-layout': this.itemLayout, 'aria-label': this.ariaLabel ?? 'Primary navigation' })
  }
}

export class LoomNavigationBarItemElement extends LoomNavigationItem {
  protected readonly itemSlot = 'navigation-bar-item'

  protected override setup(slots: Slots) {
    super.setup(slots)
    this.dataset.slot = 'navigation-bar-item'
  }

  protected override sync(signal: AbortSignal) {
    super.sync(signal)
    this.action?.control?.removeAttribute('data-slot')
    this.toggleAttribute('data-active', this.active)
    this.toggleAttribute('data-disabled', this.disabled)
  }
}

export function defineNavigationBarItem() { defineElement('loom-navigation-bar-item', LoomNavigationBarItemElement) }

export function defineNavigationBar() {
  defineNavigationBarItem()
  defineElement('loom-navigation-bar', LoomNavigationBarElement)
}

declare global {
  interface HTMLElementTagNameMap {
    'loom-navigation-bar': LoomNavigationBarElement
    'loom-navigation-bar-item': LoomNavigationBarItemElement
  }
}
