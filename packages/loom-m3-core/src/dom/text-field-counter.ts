class TextFieldCounter extends HTMLElement {
  #events?: AbortController
  #resetFrame = 0

  connectedCallback() {
    const input = this.querySelector('input')
    const counter = this.querySelector('[data-slot="text-field-counter"]')
    if (!input || !counter) return

    this.#events = new AbortController()
    const { signal } = this.#events
    const update = () => { counter.textContent = `${input.value.length} / ${input.maxLength}` }
    this.addEventListener('input', update, { signal })
    input.form?.addEventListener('reset', () => {
      cancelAnimationFrame(this.#resetFrame)
      this.#resetFrame = requestAnimationFrame(update)
    }, { signal })
    update()
  }

  disconnectedCallback() {
    this.#events?.abort()
    cancelAnimationFrame(this.#resetFrame)
  }
}

if (!customElements.get('loom-text-field-counter')) customElements.define('loom-text-field-counter', TextFieldCounter)

export {}
