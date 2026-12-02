import '@ui-sdk/web/popover'
import type { UiPopoverElement } from '@ui-sdk/web'
import { bindDockedSearch, isDockedSearchInteraction } from '@southneuhof/loom-m3-core/dom/search-view'

export async function defineDockedSearch() {
  if (customElements.get('loom-docked-search')) return

  class DockedSearch extends HTMLElement {
    #cleanup?: () => void

    connectedCallback() {
      const popover: UiPopoverElement | null = this.closest('ui-popover')
      if (!popover) return

      const listeners = new AbortController()
      const { signal } = listeners
      const sync = () => {
        if (!signal.aborted) this.toggleAttribute('data-search-open', popover.open)
      }
      popover.addEventListener('openchange', event => {
        if (event.target !== popover) return
        if (!event.detail.value && isDockedSearchInteraction(this, event.detail.reason, event.detail.event)) {
          event.preventDefault()
        }
        queueMicrotask(sync)
      }, { signal })

      const unbind = bindDockedSearch(this, open => popover.api.setOpen(open))
      queueMicrotask(sync)
      this.#cleanup = () => {
        listeners.abort()
        unbind?.()
      }
    }

    disconnectedCallback() {
      this.#cleanup?.()
    }
  }

  customElements.define('loom-docked-search', DockedSearch)
}

export { defineSearchView, LoomSearchViewElement } from './components/search-view.js'
