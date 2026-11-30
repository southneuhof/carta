import { setMenuItemMotionPositions } from '@southneuhof/loom-m3-core/dom/menu-motion.ts'
import { syncTriggerWidth } from '@southneuhof/loom-m3-core/dom/trigger-width.ts'

class MenuViewport extends HTMLElement {
  #cleanup?: () => void

  connectedCallback() {
    const surface = this.closest<HTMLElement>('ui-menu-content, ui-select-content')
    if (!surface) return

    surface.addEventListener('transitionstart', setMenuItemMotionPositions)
    const select = surface.localName === 'ui-select-content' ? surface.closest('ui-select') : null
    const trigger = select?.querySelector<HTMLElement>(':scope > ui-select-trigger > button') ?? null
    const stopWidthSync = syncTriggerWidth(trigger, surface)

    this.#cleanup = () => {
      surface.removeEventListener('transitionstart', setMenuItemMotionPositions)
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
