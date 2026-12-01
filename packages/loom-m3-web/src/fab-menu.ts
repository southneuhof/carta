const openMenus = new Set<HTMLElement & { close: () => void }>()

export function defineFabMenu() {
  if (customElements.get('loom-fab-menu')) return

  class FabMenu extends HTMLElement {
    #events?: AbortController
    #trigger?: HTMLButtonElement
    #list?: HTMLElement

    get open() {
      return openMenus.has(this)
    }

    set open(value: boolean) {
      this.#setOpen(value)
    }

    connectedCallback() {
      this.#trigger = this.querySelector<HTMLButtonElement>(
        ':scope > button:is([data-m3-action="fab-menu-trigger"], [data-slot="fab-menu-trigger"]:not([data-m3-action]))',
      ) ?? undefined
      this.#list = this.querySelector<HTMLElement>(':scope > [data-slot="fab-menu-list"]') ?? undefined
      if (this.dataset.state === 'open') openMenus.add(this)

      this.#events = new AbortController()
      const { signal } = this.#events
      this.#trigger?.addEventListener('click', () => this.#setOpen(!this.open, true), { signal })
      this.addEventListener('keydown', event => {
        if (event.key !== 'Escape' || !openMenus.has(this)) return
        event.preventDefault()
        event.stopPropagation()
        this.close(true)
      }, { signal })
      this.#list?.addEventListener('click', event => {
        if (!(event.target instanceof Element)) return
        const item = event.target.closest(
          'button:is([data-m3-action="fab-menu-item"], [data-slot="fab-menu-item"]:not([data-m3-action]))',
        )
        if (!item || item.closest('loom-fab-menu') !== this || item.matches(':disabled, [aria-disabled="true"]')) return
        if (item.dispatchEvent(new CustomEvent('select', { bubbles: true, cancelable: true }))) this.close(true)
      }, { signal })
    }

    disconnectedCallback() {
      this.#events?.abort()
      openMenus.delete(this)
    }

    close(restoreFocus = false) {
      this.#setOpen(false, true)
      if (restoreFocus) this.#trigger?.focus()
    }

    #setOpen(open: boolean, notify = false) {
      if (!this.#list || !this.#trigger) return
      const changed = this.open !== open
      if (open) openMenus.add(this)
      else openMenus.delete(this)

      const state = open ? 'open' : 'closed'
      this.dataset.state = this.#trigger.dataset.state = state
      this.#trigger.setAttribute('aria-expanded', String(open))
      this.#trigger.setAttribute('aria-label', (open ? this.dataset.closeLabel : this.#list.getAttribute('aria-label')) ?? '')
      this.#list.hidden = !open
      if (notify && changed) this.dispatchEvent(new CustomEvent('openchange', { detail: { value: open } }))
    }
  }

  customElements.define('loom-fab-menu', FabMenu)
}

const installed = new WeakSet<Document>()

export function installFabMenu(root = document) {
  if (installed.has(root)) return
  installed.add(root)

  root.addEventListener('click', event => {
    const path = event.composedPath()
    for (const menu of openMenus) {
      if (menu.ownerDocument === root && !path.includes(menu)) menu.close()
    }
  }, true)
}
