export function defineSnackbar() {
  if (customElements.get('loom-snackbar')) return

  class Snackbar extends HTMLElement {
    static observedAttributes = ['hidden', 'data-duration']

    #timer?: number

    connectedCallback() {
      this.addEventListener('click', this.#handleClick)
      this.#schedule()
    }

    disconnectedCallback() {
      this.removeEventListener('click', this.#handleClick)
      window.clearTimeout(this.#timer)
    }

    attributeChangedCallback() {
      if (this.isConnected) this.#schedule()
    }

    #schedule() {
      window.clearTimeout(this.#timer)
      const duration = Number(this.dataset.duration)
      if (!this.hidden && duration > 0) this.#timer = window.setTimeout(() => this.#dismiss('close'), duration)
    }

    #handleClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return
      const button = event.target.closest('button')
      if (button?.parentElement !== this || button.disabled) return
      const type = button.dataset.slot
      if (type !== 'snackbar-action' && type !== 'snackbar-close') return
      this.#dismiss(type === 'snackbar-action' ? 'action' : 'close')
    }

    #dismiss(event: 'action' | 'close') {
      this.hidden = true
      this.dispatchEvent(new CustomEvent(event, { bubbles: true }))
    }
  }

  customElements.define('loom-snackbar', Snackbar)
}
