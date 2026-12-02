import type { SkeletonShape } from '@southneuhof/loom-m3-core'
import { defineElement, enumAttr, LoomElement, reflectStr } from '../internal/dom.js'

const shapes: readonly SkeletonShape[] = ['xs', 'sm', 'md', 'lg', 'xl', 'none', 'full']

export class LoomSkeletonElement extends LoomElement {
  static override observedAttributes = ['shape']

  get shape() { return enumAttr(this, 'shape', shapes, 'md') }
  set shape(value: SkeletonShape) { reflectStr(this, 'shape', value) }

  protected setup() {
    this.dataset.slot = 'skeleton'
    this.setAttribute('aria-hidden', 'true')
  }

  protected sync() {
    this.dataset.shape = this.shape
  }
}

export function defineSkeleton() {
  defineElement('loom-skeleton', LoomSkeletonElement)
}

declare global {
  interface HTMLElementTagNameMap {
    'loom-skeleton': LoomSkeletonElement
  }
}
