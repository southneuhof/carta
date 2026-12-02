import type { DividerInset, Orientation } from '@southneuhof/loom-m3-core'
import { boolAttr, defineElement, enumAttr, LoomElement, reflectBool, reflectStr, setAttributes } from '../internal/dom.js'

export const orientations: readonly Orientation[] = ['horizontal', 'vertical']
const insets: readonly DividerInset[] = ['none', 'start', 'end', 'both']

export class LoomDividerElement extends LoomElement {
  static override observedAttributes = ['orientation', 'inset', 'decorative']

  get orientation() { return enumAttr(this, 'orientation', orientations, 'horizontal') }
  set orientation(value: Orientation) { reflectStr(this, 'orientation', value) }
  get inset() { return enumAttr(this, 'inset', insets, 'none') }
  set inset(value: DividerInset) { reflectStr(this, 'inset', value) }
  get decorative() { return boolAttr(this, 'decorative', true) }
  set decorative(value: boolean) { reflectBool(this, 'decorative', value, true) }

  protected setup() {
    this.dataset.slot = 'divider'
  }

  protected sync() {
    setAttributes(this, {
      'data-orientation': this.orientation,
      'data-inset': this.inset,
      role: this.decorative ? 'none' : 'separator',
      'aria-orientation': this.decorative ? undefined : this.orientation,
    })
  }
}

export function defineDivider() {
  defineElement('loom-divider', LoomDividerElement)
}

declare global {
  interface HTMLElementTagNameMap {
    'loom-divider': LoomDividerElement
  }
}
