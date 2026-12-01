import { resolveSliderGeometry } from '@southneuhof/loom-m3-core/math/slider'
import type { UiSliderElement } from '@ui-sdk/web/slider'

export function defineSliderDisplay() {
  if (customElements.get('loom-slider-display')) return

  class SliderDisplay extends HTMLElement {
    #observer?: MutationObserver

    connectedCallback() {
      const slider = this.querySelector<UiSliderElement>('ui-slider')
      if (!slider) return

      const thumbs = [...slider.querySelectorAll('[data-slot="slider-thumb"]')]
      const stops = [...slider.querySelectorAll<HTMLElement>('[data-slot="slider-stop"]')]
      const range = slider.querySelector<HTMLElement>('[data-slot="slider-range"]')
      const update = () => {
        const current = slider.value
        if (current === undefined || current === null) return
        const { values, activeStart, activeSize, isStopActive } = resolveSliderGeometry({
          min: Number(slider.getAttribute('min') ?? 0),
          max: Number(slider.getAttribute('max') ?? 100),
          values: Array.isArray(current) ? current : [current],
          centered: slider.hasAttribute('data-centered'),
        })
        thumbs.forEach((thumb, index) => {
          const output = thumb.querySelector('[data-slot="slider-value-indicator"]')
          if (output && values[index] !== undefined) output.textContent = String(values[index])
        })
        if (range) {
          const start = `${activeStart}%`
          const size = `${activeSize}%`
          if (range.style.getPropertyValue('--m3-slider-active-start') !== start) range.style.setProperty('--m3-slider-active-start', start)
          if (range.style.getPropertyValue('--m3-slider-active-size') !== size) range.style.setProperty('--m3-slider-active-size', size)
        }
        for (const stop of stops) {
          stop.toggleAttribute('data-active', isStopActive(Number(stop.dataset.value)))
        }
      }

      this.#observer = new MutationObserver(update)
      this.#observer.observe(slider, { attributeFilter: ['value', 'style', 'min', 'max', 'data-centered'], subtree: true })
      update()
    }

    disconnectedCallback() {
      this.#observer?.disconnect()
    }
  }

  customElements.define('loom-slider-display', SliderDisplay)
}
