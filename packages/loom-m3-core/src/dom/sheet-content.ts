class SheetContent extends HTMLElement {
  #events?: AbortController

  connectedCallback() {
    const sheet = this.closest('ui-dialog')
    if (!sheet) return

    this.#events = new AbortController()
    sheet.addEventListener('openchange', event => {
      if (!(event instanceof CustomEvent)) return
      const reason: unknown = event.detail?.reason
      if ((reason === 'escape-key' && this.dataset.closeEscape === 'false') ||
        (reason === 'outside-press' && this.dataset.closeOutside === 'false')) event.preventDefault()
    }, { signal: this.#events.signal })
  }

  disconnectedCallback() {
    this.#events?.abort()
  }
}

if (!customElements.get('loom-sheet-content')) customElements.define('loom-sheet-content', SheetContent)

export {}
