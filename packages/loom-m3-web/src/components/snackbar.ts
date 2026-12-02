import { close } from '@southneuhof/loom-m3-core/icons'
import { boolAttr, createIcon, defineElement, dispatch, ensureRipple, LoomElement, numAttr, reflectBool, reflectStr, setAttributes, slotPart, strAttr } from '../internal/dom.js'
import type { Slots } from '../internal/dom.js'

export class LoomSnackbarElement extends LoomElement {
  static override observedAttributes = ['open', 'hidden', 'message', 'action-label', 'closable', 'duration', 'data-duration']

  #legacy = false
  #slots?: Slots
  #message?: HTMLElement
  #action?: HTMLButtonElement
  #close?: HTMLButtonElement
  #timer?: number
  #visible?: boolean
  #duration?: number
  #reflecting = false

  get open() { return boolAttr(this, 'open', this.#legacy && !this.hidden) }
  set open(value: boolean) { reflectBool(this, 'open', value, this.#legacy && !this.hidden) }
  get message() { return strAttr(this, 'message') }
  set message(value: string | undefined) { reflectStr(this, 'message', value) }
  get actionLabel() { return strAttr(this, 'action-label') }
  set actionLabel(value: string | undefined) { reflectStr(this, 'action-label', value) }
  get closable() { return boolAttr(this, 'closable') }
  set closable(value: boolean) { reflectBool(this, 'closable', value) }
  get duration() { return numAttr(this, 'duration') ?? numAttr(this, 'data-duration') ?? (this.#legacy ? 0 : 4000) }
  set duration(value: number) { reflectStr(this, 'duration', value) }

  override disconnectedCallback() {
    super.disconnectedCallback()
    this.#clearTimer()
  }

  override attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null) {
    if (this.#reflecting || oldValue === newValue) return
    if (name === 'hidden' && this.#visible !== undefined) {
      this.#reflecting = true
      reflectBool(this, 'open', !this.hidden)
      this.#reflecting = false
    }
    super.attributeChangedCallback(name, oldValue, newValue)
  }

  protected setup(slots: Slots) {
    this.#legacy = this.dataset.slot === 'snackbar' && Boolean(this.querySelector(':scope > [data-slot="snackbar-message"]'))
    if (this.#legacy) return

    const doc = this.ownerDocument
    this.#slots = slots
    ensureRipple(doc)
    setAttributes(this, { 'data-slot': 'snackbar', role: 'status', 'aria-live': 'polite' })
    const content = slots.default.some(node => node instanceof Element || Boolean(node.textContent?.trim())) ? slots.default : []
    this.#message = slotPart(doc, 'div', 'snackbar-message', content)
    this.#action = slotPart(doc, 'button', 'snackbar-action', slots.named.get('action') ?? [], { type: 'button' })
    this.#close = slotPart(doc, 'button', 'snackbar-close', slots.named.get('close-icon') ?? [
      createIcon(close, { 'data-slot': 'snackbar-close-icon', width: 20, height: 20 }, doc),
    ], { type: 'button', 'aria-label': 'Dismiss notification' })
    this.replaceChildren(this.#message)
  }

  protected sync(signal: AbortSignal) {
    if (this.#slots && this.#message && this.#action && this.#close) {
      if (!this.#slots.default.some(node => node instanceof Element || Boolean(node.textContent?.trim()))) {
        this.#message.textContent = this.message ?? ''
      }
      if (!this.#slots.named.has('action')) this.#action.textContent = this.actionLabel ?? ''
      if (this.actionLabel || this.#slots.named.has('action')) {
        if (this.#action.parentNode !== this) this.#message.after(this.#action)
      } else this.#action.remove()
      if (this.closable) {
        if (this.#close.parentNode !== this) this.append(this.#close)
      } else this.#close.remove()
    }

    const open = this.open
    const changed = open !== this.#visible
    const notify = this.#visible !== undefined && changed
    this.#visible = open
    this.#reflecting = true
    this.hidden = !open
    reflectBool(this, 'open', open)
    this.#reflecting = false
    if (changed || this.duration !== this.#duration || this.#timer === undefined) {
      this.#clearTimer()
      this.#duration = this.duration
      if (open && this.#duration > 0) this.#timer = this.ownerDocument.defaultView?.setTimeout(() => this.#dismiss('close'), this.#duration)
    }

    this.addEventListener('click', event => {
      if (!(event.target instanceof Element)) return
      const button = event.target.closest('button')
      if (button?.parentElement !== this || button.disabled || event.defaultPrevented) return
      if (button.dataset.slot === 'snackbar-action') this.#dismiss('action')
      if (button.dataset.slot === 'snackbar-close') this.#dismiss('close')
    }, { signal })
    if (notify) dispatch(this, 'openchange', { open })
  }

  #clearTimer() {
    this.ownerDocument.defaultView?.clearTimeout(this.#timer)
    this.#timer = undefined
  }

  #dismiss(event: 'action' | 'close') {
    this.open = false
    dispatch(this, event)
  }
}

export function defineSnackbar() { defineElement('loom-snackbar', LoomSnackbarElement) }

declare global {
  interface HTMLElementTagNameMap {
    'loom-snackbar': LoomSnackbarElement
  }
}
