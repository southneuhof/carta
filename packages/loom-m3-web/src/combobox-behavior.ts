import type { ComboboxQueryChangeReason, UiComboboxElement } from '@ui-sdk/web/combobox'

const blurReasons = new Set<ComboboxQueryChangeReason>(['outside-press', 'focus-out', 'window-blur', 'escape-key', 'anchor-hidden'])

export function defineComboboxBehavior() {
  if (customElements.get('loom-combobox-behavior')) return

  class ComboboxBehavior extends HTMLElement {
    #events?: AbortController

    connectedCallback() {
      const combobox = this.querySelector<UiComboboxElement>(':scope > ui-combobox')
      if (!combobox) return

      this.#events = new AbortController()
      const { signal } = this.#events
      const open = (event: Event) => {
        if (event.target instanceof HTMLInputElement && event.target.closest('ui-combobox') === combobox && !event.target.disabled && !combobox.open) {
          combobox.api.setOpen(true)
        }
      }
      if (this.hasAttribute('data-open-on-focus')) this.addEventListener('focusin', open, { signal })
      if (this.hasAttribute('data-open-on-click')) this.addEventListener('click', open, { signal })

      const preserveQueryOnBlur = this.hasAttribute('data-preserve-query-on-blur')
      const preserveQueryOnSelect = this.hasAttribute('data-preserve-query-on-select')
      combobox.addEventListener('querychange', event => {
        const { reason } = event.detail
        if ((preserveQueryOnSelect && reason === 'item-press') || (preserveQueryOnBlur && blurReasons.has(reason))) {
          event.preventDefault()
        }
      }, { signal })

      if (!this.hasAttribute('data-reset-value-on-clear')) {
        combobox.addEventListener('valuechange', event => {
          if (event.defaultPrevented || event.detail.reason !== 'clear-press') return
          event.preventDefault()
          combobox.api.setQuery('', { reason: 'clear-press', event: event.detail.event })
        }, { signal })
      }
    }

    disconnectedCallback() {
      this.#events?.abort()
    }
  }

  customElements.define('loom-combobox-behavior', ComboboxBehavior)
}
