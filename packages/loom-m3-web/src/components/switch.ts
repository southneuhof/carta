import '@ui-sdk/web/switch'
import { check, close } from '@southneuhof/loom-m3-core/icons'
import { boolAttr, createIcon, defineElement, dispatch, reflectBool, reflectStr, setAttributes, slotPart } from '../internal/dom.js'
import type { Slots } from '../internal/dom.js'
import { LoomFormToggle } from '../internal/labeled-control.js'

export class LoomSwitchElement extends LoomFormToggle {
  static override observedAttributes = [...LoomFormToggle.observedAttributes, 'checked', 'show-icons']
  protected readonly control = this.ownerDocument.createElement('ui-switch')
  #thumb = this.ownerDocument.createElement('ui-switch-thumb')
  #onIcon?: HTMLElement
  #offIcon?: HTMLElement
  #customOn = false
  #customOff = false

  get checked() { return boolAttr(this, 'checked') }
  set checked(value: boolean) { reflectBool(this, 'checked', value) }
  get showIcons() { return boolAttr(this, 'show-icons') }
  set showIcons(value: boolean) { reflectBool(this, 'show-icons', value) }

  protected setup(slots: Slots) {
    const doc = this.ownerDocument
    const on = slots.named.get('thumb-on-icon')
    const off = slots.named.get('thumb-off-icon')
    this.#customOn = Boolean(on)
    this.#customOff = Boolean(off)
    this.#onIcon = slotPart(doc, 'span', 'switch-thumb-on-icon', on ?? [
      createIcon(check, { 'data-slot': 'switch-check', width: 16, height: 16 }, doc),
    ])
    this.#offIcon = slotPart(doc, 'span', 'switch-thumb-off-icon', off ?? [
      createIcon(close, { 'data-slot': 'switch-close', width: 16, height: 16 }, doc),
    ])
    setAttributes(this.#thumb, { 'data-slot': 'switch-thumb', 'aria-hidden': true })
    this.#thumb.append(slotPart(doc, 'span', 'switch-thumb-shape', []))
    this.control.append(this.#thumb)
    reflectStr(this.control, 'default-checked', String(this.checked))
    this.syncForm()
    this.setupLabel(slots, 'switch')
  }

  protected sync(signal: AbortSignal) {
    this.syncLabel()
    this.syncForm()
    if (this.control.checked !== this.checked) this.control.checked = this.checked
    this.#thumb.dataset.icon = String(this.showIcons || this.#customOff)
    if (this.#onIcon) {
      if (this.showIcons || this.#customOn) {
        if (this.#onIcon.parentNode !== this.#thumb) this.#thumb.firstChild?.after(this.#onIcon)
      } else this.#onIcon.remove()
    }
    if (this.#offIcon) {
      if (this.showIcons || this.#customOff) {
        if (this.#offIcon.parentNode !== this.#thumb) this.#thumb.append(this.#offIcon)
      } else this.#offIcon.remove()
    }
    this.control.addEventListener('checkedchange', event => {
      const checked = event.detail.value
      queueMicrotask(() => {
        if (!this.isConnected || event.defaultPrevented || this.control.checked !== checked) return
        this.checked = checked
        dispatch(this, 'checkedchange', { checked })
      })
    }, { signal })
    this.control.addEventListener('keydown', event => {
      if (event.key !== 'Enter' || event.defaultPrevented) return
      event.preventDefault()
      if (!event.repeat && !this.control.matches(':disabled, [aria-disabled="true"]')) this.control.click()
    }, { capture: true, signal })
  }
}

export function defineSwitch() { defineElement('loom-switch', LoomSwitchElement) }

declare global {
  interface HTMLElementTagNameMap {
    'loom-switch': LoomSwitchElement
  }
}
