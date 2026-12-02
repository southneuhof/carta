import type { UiComboboxElement } from '@ui-sdk/web/combobox'
import { bindComboboxBehavior } from './internal/combobox-behavior.js'

export function defineComboboxBehavior() {
  if (customElements.get('loom-combobox-behavior')) return

  class ComboboxBehavior extends HTMLElement {
    #events?: AbortController

    connectedCallback() {
      const combobox = this.querySelector<UiComboboxElement>(':scope > ui-combobox')
      if (!combobox) return

      this.#events = new AbortController()
      bindComboboxBehavior(this, combobox, {
        openOnFocus: this.hasAttribute('data-open-on-focus'),
        openOnClick: this.hasAttribute('data-open-on-click'),
        preserveQueryOnBlur: this.hasAttribute('data-preserve-query-on-blur'),
        preserveQueryOnSelect: this.hasAttribute('data-preserve-query-on-select'),
        resetValueOnClear: this.hasAttribute('data-reset-value-on-clear'),
      }, this.#events.signal)
    }

    disconnectedCallback() {
      this.#events?.abort()
    }
  }

  customElements.define('loom-combobox-behavior', ComboboxBehavior)
}
