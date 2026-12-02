import '@ui-sdk/web/toolbar'
import type { Orientation, ToolbarColor, ToolbarVariant } from '@southneuhof/loom-m3-core'
import { LoomActionElement, NativeAction, handleAction } from '../internal/action.js'
import { boolAttr, defineElement, ensureRipple, enumAttr, LoomElement, reflectBool, reflectStr, setAttributes, slotPart } from '../internal/dom.js'
import type { Slots } from '../internal/dom.js'

export class LoomToolbarElement extends LoomElement {
  static override observedAttributes = ['variant', 'color', 'orientation', 'loop', 'aria-label']
  #toolbar = this.ownerDocument.createElement('ui-toolbar')
  #group?: HTMLElement

  get variant() { return enumAttr(this, 'variant', ['docked', 'floating'], 'docked') }
  set variant(value: ToolbarVariant) { reflectStr(this, 'variant', value) }
  get color() { return enumAttr(this, 'color', ['standard', 'vibrant'], 'standard') }
  set color(value: ToolbarColor) { reflectStr(this, 'color', value) }
  get orientation() { return enumAttr(this, 'orientation', ['horizontal', 'vertical'], 'horizontal') }
  set orientation(value: Orientation) { reflectStr(this, 'orientation', value) }
  get loop() { return boolAttr(this, 'loop', true) }
  set loop(value: boolean) { reflectBool(this, 'loop', value, true) }

  protected setup(slots: Slots) {
    const action = slots.named.get('action')
    this.#toolbar.dataset.slot = 'toolbar'
    this.#toolbar.append(...slots.default)
    if (action) {
      const doc = this.ownerDocument
      this.#group = slotPart(doc, 'div', 'toolbar-with-fab', [this.#toolbar, slotPart(doc, 'div', 'toolbar-fab', action)])
    }
    this.replaceChildren(this.#group ?? this.#toolbar)
  }

  protected sync() {
    this.#toolbar.orientation = this.orientation
    this.#toolbar.loop = this.loop
    setAttributes(this.#toolbar, {
      'data-variant': this.variant, 'data-color': this.color, 'data-orientation': this.orientation,
      'aria-label': this.ariaLabel,
    })
    if (this.#group) this.#group.dataset.orientation = this.orientation
  }
}

export class LoomToolbarButtonElement extends LoomActionElement {
  #part = this.ownerDocument.createElement('ui-toolbar-button')

  protected setup(slots: Slots) {
    this.#part.focusableWhenDisabled = false
    this.action = new NativeAction(this.#part, slots.default, 'toolbar-button', 'toolbar-button')
    ensureRipple(this.ownerDocument)
    this.replaceChildren(this.#part)
  }

  protected sync(signal: AbortSignal) {
    this.#part.disabled = this.disabled
    const control = this.action?.sync(this.actionOptions, { 'aria-label': this.ariaLabel })
    if (control) handleAction(control, this.disabled, signal)
  }
}

export function defineToolbarButton() { defineElement('loom-toolbar-button', LoomToolbarButtonElement) }

export function defineToolbar() {
  defineToolbarButton()
  defineElement('loom-toolbar', LoomToolbarElement)
}

declare global {
  interface HTMLElementTagNameMap {
    'loom-toolbar': LoomToolbarElement
    'loom-toolbar-button': LoomToolbarButtonElement
  }
}
