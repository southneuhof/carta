const openMenus = new Set<FabMenu>()

class FabMenu extends HTMLElement {
  #events?: AbortController
  #trigger?: HTMLButtonElement
  #list?: HTMLElement

  connectedCallback() {
    this.#trigger = this.querySelector<HTMLButtonElement>(':scope > button[data-slot="fab-menu-trigger"]') ?? undefined
    this.#list = this.querySelector<HTMLElement>(':scope > [data-slot="fab-menu-list"]') ?? undefined
    if (this.dataset.state === 'open') openMenus.add(this)

    this.#events = new AbortController()
    const { signal } = this.#events
    this.#trigger?.addEventListener('click', () => this.#setOpen(!openMenus.has(this)), { signal })
    this.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || !openMenus.has(this)) return
      event.preventDefault()
      event.stopPropagation()
      this.close(true)
    }, { signal })
    this.#list?.addEventListener('click', event => {
      if (!(event.target instanceof Element)) return
      const item = event.target.closest('button[data-slot="fab-menu-item"]')
      if (!item || item.closest('loom-fab-menu') !== this || item.matches(':disabled, [aria-disabled="true"]')) return
      if (item.dispatchEvent(new CustomEvent('select', { bubbles: true, cancelable: true }))) this.close(true)
    }, { signal })
  }

  disconnectedCallback() {
    this.#events?.abort()
    openMenus.delete(this)
  }

  close(restoreFocus = false) {
    this.#setOpen(false)
    if (restoreFocus) this.#trigger?.focus()
  }

  #setOpen(open: boolean) {
    if (!this.#list || !this.#trigger) return
    if (open) openMenus.add(this)
    else openMenus.delete(this)

    const state = open ? 'open' : 'closed'
    this.dataset.state = this.#trigger.dataset.state = state
    this.#trigger.setAttribute('aria-expanded', String(open))
    this.#trigger.setAttribute('aria-label', (open ? this.dataset.closeLabel : this.#list.getAttribute('aria-label')) ?? '')
    this.#list.hidden = !open
  }
}

if (!customElements.get('loom-fab-menu')) customElements.define('loom-fab-menu', FabMenu)

document.addEventListener('click', event => {
  const path = event.composedPath()
  for (const menu of openMenus) {
    if (!path.includes(menu)) menu.close()
  }
}, true)
