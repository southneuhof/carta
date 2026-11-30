import type { UiSliderElement } from '@ui-sdk/web/slider'

class SliderDisplay extends HTMLElement {
  #observer?: MutationObserver

  connectedCallback() {
    const slider = this.querySelector<UiSliderElement>('ui-slider')
    if (!slider) return

    const thumbs = [...slider.querySelectorAll('[data-slot="slider-thumb"]')]
    const stops = [...slider.querySelectorAll<HTMLElement>('[data-slot="slider-stop"]')]
    const update = () => {
      const current = slider.value
      if (current === undefined || current === null) return
      const values = Array.isArray(current) ? current : [current]
      thumbs.forEach((thumb, index) => {
        const output = thumb.querySelector('[data-slot="slider-value-indicator"]')
        if (output && values[index] !== undefined) output.textContent = String(values[index])
      })
      const start = values.length > 1 ? Math.min(...values) : Number(slider.getAttribute('min'))
      const end = Math.max(...values)
      for (const stop of stops) {
        const value = Number(stop.dataset.value)
        stop.toggleAttribute('data-active', value >= start && value <= end)
      }
    }

    this.#observer = new MutationObserver(update)
    this.#observer.observe(slider, { attributeFilter: ['value', 'style'], subtree: true })
    update()
  }

  disconnectedCallback() {
    this.#observer?.disconnect()
  }
}

customElements.define('loom-slider-display', SliderDisplay)
