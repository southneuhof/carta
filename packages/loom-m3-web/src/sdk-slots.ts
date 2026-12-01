export function defineSdkSlots() {
  if (customElements.get('loom-sdk-slots')) return

  class SdkSlots extends HTMLElement {
    #observer?: MutationObserver

    connectedCallback() {
      if (this.parentElement?.closest('loom-sdk-slots')) return

      const restore = (element: Element) => {
        const slot = element.getAttribute('data-loom-slot')
        if (slot && element.getAttribute('data-slot') !== slot) element.setAttribute('data-slot', slot)
      }
      const observe = (root: Element) => {
        if (root.hasAttribute('data-loom-slot')) {
          this.#observer?.observe(root, { attributeFilter: ['data-slot'] })
          restore(root)
        }
        for (const element of root.querySelectorAll('[data-loom-slot]')) {
          this.#observer?.observe(element, { attributeFilter: ['data-slot'] })
          restore(element)
        }
      }
      this.#observer = new MutationObserver(records => {
        for (const record of records) {
          if (record.type === 'attributes' && record.target instanceof Element) restore(record.target)
          for (const node of record.addedNodes) {
            if (node instanceof Element) observe(node)
          }
        }
      })
      this.#observer.observe(this, { childList: true, subtree: true })
      observe(this)
    }

    disconnectedCallback() {
      this.#observer?.disconnect()
    }
  }

  customElements.define('loom-sdk-slots', SdkSlots)
}
