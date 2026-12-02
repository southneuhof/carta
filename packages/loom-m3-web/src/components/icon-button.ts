import type { IconButtonVariant, IconButtonWidth } from '@southneuhof/loom-m3-core'
import { LoomToggleAction } from '../internal/action.js'
import { defineElement, enumAttr, reflectStr, slotPart } from '../internal/dom.js'
import type { Slots } from '../internal/dom.js'

const variants: readonly IconButtonVariant[] = ['filled', 'tonal', 'outlined', 'standard']
const widths: readonly IconButtonWidth[] = ['narrow', 'default', 'wide']

export class LoomIconButtonElement extends LoomToggleAction {
  static override observedAttributes = [...LoomToggleAction.observedAttributes, 'width']
  #defaultIcon?: HTMLElement
  #selectedIcon?: HTMLElement

  get variant() { return enumAttr(this, 'variant', variants, 'standard') }
  set variant(value: IconButtonVariant) { reflectStr(this, 'variant', value) }
  get width() { return enumAttr(this, 'width', widths, 'default') }
  set width(value: IconButtonWidth) { reflectStr(this, 'width', value) }

  protected get actionSlot() { return 'icon-button' }
  protected get appearance() { return { 'data-variant': this.variant, 'data-width': this.width } }

  protected content(slots: Slots) {
    const icon = 'icon-button-icon'
    const doc = this.ownerDocument
    this.#defaultIcon = slotPart(doc, 'span', icon, slots.default, { 'aria-hidden': true })
    const selected = slots.named.get('selected')
    if (!selected) return [this.#defaultIcon]
    this.#defaultIcon.dataset.actionDefault = ''
    this.#selectedIcon = slotPart(doc, 'span', icon, selected, { 'aria-hidden': true, 'data-action-selected': '' })
    return [this.#defaultIcon, this.#selectedIcon]
  }

  protected override sync(signal: AbortSignal) {
    super.sync(signal)
    if (!this.#defaultIcon || !this.#selectedIcon) return
    this.#defaultIcon.hidden = this.selected
    this.#selectedIcon.hidden = !this.selected
  }
}

export function defineIconButton() {
  defineElement('loom-icon-button', LoomIconButtonElement)
}

declare global {
  interface HTMLElementTagNameMap {
    'loom-icon-button': LoomIconButtonElement
  }
}
