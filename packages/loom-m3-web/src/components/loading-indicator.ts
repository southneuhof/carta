import { bindOffscreenPause } from '@southneuhof/loom-m3-core/dom/offscreen-pause'
import { loadingIndicator } from '@southneuhof/loom-m3-core/icons'
import type { LoadingIndicatorSize } from '@southneuhof/loom-m3-core'
import { boolAttr, createIcon, defineElement, enumAttr, LoomElement, reflectBool, reflectStr, setAttributes, strAttr } from '../internal/dom.js'

const sizes: readonly LoadingIndicatorSize[] = ['sm', 'md', 'lg']

export class LoomLoadingIndicatorElement extends LoomElement {
  static override observedAttributes = ['contained', 'size', 'label']

  get contained() { return boolAttr(this, 'contained') }
  set contained(value: boolean) { reflectBool(this, 'contained', value) }
  get size() { return enumAttr(this, 'size', sizes, 'md') }
  set size(value: LoadingIndicatorSize) { reflectStr(this, 'size', value) }
  get label() { return strAttr(this, 'label', 'Loading') }
  set label(value: string) { reflectStr(this, 'label', value) }

  protected setup() {
    setAttributes(this, { 'data-slot': 'loading-indicator', role: 'progressbar' })
    this.replaceChildren(createIcon(loadingIndicator, { 'data-slot': 'loading-indicator-shape' }, this.ownerDocument))
  }

  protected sync(signal: AbortSignal) {
    setAttributes(this, { 'data-size': this.size, 'data-contained': this.contained ? '' : undefined, 'aria-label': this.label })
    signal.addEventListener('abort', bindOffscreenPause(this), { once: true })
  }
}

export function defineLoadingIndicator() { defineElement('loom-loading-indicator', LoomLoadingIndicatorElement) }

declare global {
  interface HTMLElementTagNameMap {
    'loom-loading-indicator': LoomLoadingIndicatorElement
  }
}
