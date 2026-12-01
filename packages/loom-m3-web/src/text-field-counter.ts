import { formatFieldCounter } from '@southneuhof/loom-m3-core/contracts'

export function defineTextFieldCounter() {
  if (customElements.get('loom-text-field-counter')) return

  class TextFieldCounter extends HTMLElement {
    #childObserver?: MutationObserver
    #events?: AbortController
    #resetFrame = 0

    connectedCallback() {
      if (this.#bind()) return

      this.#childObserver ??= new MutationObserver(() => {
        if (this.#bind()) this.#childObserver?.disconnect()
      })
      this.#childObserver.observe(this, { childList: true, subtree: true })
    }

    #bind() {
      const input = this.querySelector<HTMLInputElement | HTMLTextAreaElement>('input, textarea')
      const counter = this.querySelector('[data-slot="text-field-counter"]')
      if (!input || !counter) return false

      this.#events = new AbortController()
      const { signal } = this.#events
      const update = () => { counter.textContent = formatFieldCounter(input.value.length, input.maxLength) }
      this.addEventListener('input', update, { signal })
      input.form?.addEventListener('reset', () => {
        cancelAnimationFrame(this.#resetFrame)
        this.#resetFrame = requestAnimationFrame(update)
      }, { signal })
      update()
      return true
    }

    disconnectedCallback() {
      this.#childObserver?.disconnect()
      this.#events?.abort()
      cancelAnimationFrame(this.#resetFrame)
    }
  }

  customElements.define('loom-text-field-counter', TextFieldCounter)
}
