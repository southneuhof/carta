import type { ListItemLines } from '@southneuhof/loom-m3-core'
import { boolAttr, defineElement, enumAttr, numAttr, optionalPart, reflectBool, reflectStr, slotPart } from '../internal/dom.js'
import type { Slots } from '../internal/dom.js'
import { LoomSurfaceElement } from '../internal/surface.js'

type ListItemVariant = 'standard' | 'segmented'
const variants: readonly ListItemVariant[] = ['standard', 'segmented']

export class LoomListItemElement extends LoomSurfaceElement {
  static override observedAttributes = [...LoomSurfaceElement.observedAttributes, 'lines', 'variant', 'selected']

  get lines(): ListItemLines {
    const lines = numAttr(this, 'lines')
    return lines === 2 || lines === 3 ? lines : 1
  }
  set lines(value: ListItemLines) { reflectStr(this, 'lines', value) }
  get variant() { return enumAttr(this, 'variant', variants, 'standard') }
  set variant(value: ListItemVariant) { reflectStr(this, 'variant', value) }
  get selected() { return boolAttr(this, 'selected') }
  set selected(value: boolean) { reflectBool(this, 'selected', value) }

  protected setup(slots: Slots) {
    const doc = this.ownerDocument
    const body = slotPart(doc, 'span', 'list-item-body', [
      ...optionalPart(doc, 'span', 'list-item-overline', slots.named.get('overline')),
      slotPart(doc, 'span', 'list-item-headline', slots.default),
      ...optionalPart(doc, 'span', 'list-item-supporting', slots.named.get('supporting')),
    ])
    this.setupSurface('list-item', [
      ...optionalPart(doc, 'span', 'list-item-leading', slots.named.get('leading')),
      slotPart(doc, 'span', 'list-item-content', [body]),
      ...optionalPart(doc, 'span', 'list-item-trailing', slots.named.get('trailing')),
    ])
  }

  protected sync(signal: AbortSignal) {
    this.dataset.variant = this.variant
    this.syncSurface(signal, { 'data-lines': this.lines, 'data-variant': this.variant }, this.selected)
  }
}

export function defineListItem() {
  defineElement('loom-list-item', LoomListItemElement)
}

declare global {
  interface HTMLElementTagNameMap {
    'loom-list-item': LoomListItemElement
  }
}
