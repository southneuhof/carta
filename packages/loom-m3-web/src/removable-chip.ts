export function defineRemovableChip() {
  if (customElements.get('loom-removable-chip')) return

  class RemovableChip extends HTMLElement {
    connectedCallback() {
      this.addEventListener('click', this.#remove)
    }

    disconnectedCallback() {
      this.removeEventListener('click', this.#remove)
    }

    #remove = (event: MouseEvent) => {
      if (event.defaultPrevented || !(event.target instanceof Element)) return
      const button = event.target.closest('button[data-slot="chip-remove"]')
      if (button?.parentElement !== this || button.matches(':disabled, [aria-disabled="true"]')) return
      if (button.dispatchEvent(new CustomEvent('remove', { bubbles: true, cancelable: true }))) this.remove()
    }
  }

  customElements.define('loom-removable-chip', RemovableChip)
}
