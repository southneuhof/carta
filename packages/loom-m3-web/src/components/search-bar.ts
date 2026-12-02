import { clearSearchInput } from '@southneuhof/loom-m3-core/dom/search-bar'
import { close, search } from '@southneuhof/loom-m3-core/icons'
import { boolAttr, createIcon, defineElement, dispatch, ensureRipple, optionalPart, reflectBool, reflectStr, setAttributes, slotPart, strAttr } from '../internal/dom.js'
import type { Slots } from '../internal/dom.js'
import { LoomTextControl } from '../internal/text-control.js'

export class LoomSearchBarElement extends LoomTextControl<HTMLInputElement> {
  static override observedAttributes = [...LoomTextControl.observedAttributes, 'clearable', 'autocomplete']
  protected readonly input = this.ownerDocument.createElement('input')
  #clear = slotPart(this.ownerDocument, 'button', 'search-bar-clear', [], { type: 'button', 'aria-label': 'Clear search' })
  #trailing?: HTMLElement

  get clearable() { return boolAttr(this, 'clearable', true) }
  set clearable(value: boolean) { reflectBool(this, 'clearable', value, true) }
  get autocomplete() { return strAttr(this, 'autocomplete') }
  set autocomplete(value: string | undefined) { reflectStr(this, 'autocomplete', value) }

  protected override get inputLabel() { return this.ariaLabel ?? (this.hasAttribute('aria-labelledby') ? null : 'Search') }
  protected override get inputPlaceholder() { return this.placeholder ?? 'Search' }

  protected setup(slots: Slots) {
    const doc = this.ownerDocument
    ensureRipple(doc)
    setAttributes(this, { 'data-slot': 'search-bar', role: 'search' })
    setAttributes(this.input, { type: 'search', 'data-slot': 'search-bar-input' })
    const leading = slotPart(doc, 'span', 'search-bar-leading', slots.named.get('leading') ?? [
      createIcon(search, { 'data-slot': 'search-bar-search', width: 24, height: 24 }, doc),
    ], { 'aria-hidden': true })
    this.#clear.append(...(slots.named.get('clear-icon') ?? [
      createIcon(close, { 'data-slot': 'search-bar-clear-icon', width: 24, height: 24 }, doc),
    ]))
    const trailing = optionalPart(doc, 'span', 'search-bar-trailing', slots.named.get('trailing'))
    this.#trailing = trailing[0]
    this.replaceChildren(leading, this.input, ...trailing)
  }

  protected override sync(signal: AbortSignal) {
    this.toggleAttribute('data-disabled', this.disabled)
    this.#clear.disabled = this.disabled
    reflectStr(this.input, 'autocomplete', this.autocomplete)
    super.sync(signal)
    this.input.addEventListener('keydown', event => {
      if (event.key !== 'Enter' || event.isComposing || event.defaultPrevented || this.input.matches(':disabled')) return
      event.preventDefault()
      dispatch(this, 'search', { value: this.value })
    }, { signal })
    this.#clear.addEventListener('click', event => {
      if (!event.defaultPrevented && clearSearchInput(this.input)) dispatch(this, 'clear')
    }, { signal })
  }

  protected update() {
    if (this.clearable && this.value) {
      if (this.#clear.parentNode !== this) this.insertBefore(this.#clear, this.#trailing ?? null)
    } else this.#clear.remove()
  }
}

export function defineSearchBar() { defineElement('loom-search-bar', LoomSearchBarElement) }

declare global {
  interface HTMLElementTagNameMap {
    'loom-search-bar': LoomSearchBarElement
  }
}
