import { animateMenuItems } from './menu-motion'
import { syncTriggerWidth } from './trigger-width'

class MenuViewport extends HTMLElement {
  #cleanup?: () => void

  connectedCallback() {
    const surface = this.closest<HTMLElement>('ui-menu-content, ui-menu-sub-content, ui-select-content, ui-combobox-content, ui-popover-content')
    if (!surface) return

    surface.addEventListener('transitionrun', animateMenuItems)
    const select = surface.localName === 'ui-select-content' ? surface.closest('ui-select') : null
    const combobox = surface.localName === 'ui-combobox-content' && surface.dataset.matchWidth !== 'false'
      ? surface.closest('ui-combobox')
      : null
    const trigger = select?.querySelector<HTMLElement>('[data-slot="select-trigger"]') ??
      combobox?.querySelector<HTMLElement>('[data-slot="combobox-anchor"], input[data-slot="combobox-input"]') ?? null
    const stopWidthSync = syncTriggerWidth(trigger, surface)

    this.#cleanup = () => {
      surface.removeEventListener('transitionrun', animateMenuItems)
      stopWidthSync()
    }
  }

  disconnectedCallback() {
    this.#cleanup?.()
  }
}

if (!customElements.get('loom-menu-viewport')) {
  customElements.define('loom-menu-viewport', MenuViewport)
}
