import { bindCarouselNavigation } from '@southneuhof/loom-m3-core/dom/carousel'
import { chevronLeft, chevronRight } from '@southneuhof/loom-m3-core/icons'
import type { CarouselLayout } from '@southneuhof/loom-m3-core'
import { createIcon, defineElement, ensureRipple, enumAttr, LoomElement, nextId, optionalPart, reflectStr, setAttributes, slotPart, strAttr } from '../internal/dom.js'
import type { Slots } from '../internal/dom.js'

const layouts: readonly CarouselLayout[] = ['multi-browse', 'uncontained', 'uncontained-multi-aspect', 'hero', 'center-aligned-hero', 'full-screen']

export class LoomCarouselElement extends LoomElement {
  static override observedAttributes = ['layout', 'aria-label', 'previous-label', 'next-label']
  #track!: HTMLElement
  #previous!: HTMLButtonElement
  #next!: HTMLButtonElement

  get layout() { return enumAttr(this, 'layout', layouts, 'multi-browse') }
  set layout(value: CarouselLayout) { reflectStr(this, 'layout', value) }
  get previousLabel() { return strAttr(this, 'previous-label', 'Previous item') }
  set previousLabel(value: string) { reflectStr(this, 'previous-label', value) }
  get nextLabel() { return strAttr(this, 'next-label', 'Next item') }
  set nextLabel(value: string) { reflectStr(this, 'next-label', value) }

  protected setup(slots: Slots) {
    const doc = this.ownerDocument
    const id = nextId('loom-carousel-track')
    const stage = slotPart(doc, 'div', 'carousel-stage', slots.default)
    this.#track = slotPart(doc, 'div', 'carousel-track', [slotPart(doc, 'div', 'carousel-scroll-content', [stage])], {
      id, role: 'group', 'aria-roledescription': 'carousel', tabindex: 0, class: 'm3-focus-ring',
    })
    const button = (direction: 'prev' | 'next', icon: typeof chevronLeft | typeof chevronRight) =>
      slotPart(doc, 'button', 'icon-button', [createIcon(icon, { width: 24, height: 24 }, doc)], {
        type: 'button', 'aria-controls': id, 'data-m3-action': 'icon-button', 'data-variant': 'tonal',
        'data-size': 'sm', 'data-shape': 'round', [`data-carousel-${direction}`]: '',
      })
    this.#previous = button('prev', chevronLeft)
    this.#next = button('next', chevronRight)
    this.dataset.slot = 'carousel'
    this.replaceChildren(this.#track, slotPart(doc, 'div', 'carousel-controls', [this.#previous, this.#next]))
    ensureRipple(doc)
  }

  protected sync(signal: AbortSignal) {
    this.dataset.layout = this.layout
    this.#track.setAttribute('aria-label', this.ariaLabel ?? 'Carousel')
    this.#previous.setAttribute('aria-label', this.previousLabel)
    this.#next.setAttribute('aria-label', this.nextLabel)
    if (typeof ResizeObserver !== 'undefined') signal.addEventListener('abort', bindCarouselNavigation(this), { once: true })
  }
}

export class LoomCarouselItemElement extends LoomElement {
  static override observedAttributes = ['aria-label']

  protected setup(slots: Slots) {
    const doc = this.ownerDocument
    this.dataset.slot = 'carousel-item'
    this.replaceChildren(slotPart(doc, 'div', 'carousel-item-frame', [
      slotPart(doc, 'div', 'carousel-item-visual', slots.default),
      ...optionalPart(doc, 'div', 'carousel-item-label', slots.named.get('label')),
    ]))
  }

  protected sync() {
    setAttributes(this, { role: this.ariaLabel ? 'group' : undefined, 'aria-roledescription': this.ariaLabel ? 'slide' : undefined })
  }
}

export function defineCarouselItem() { defineElement('loom-carousel-item', LoomCarouselItemElement) }

export function defineCarousel() {
  defineCarouselItem()
  defineElement('loom-carousel', LoomCarouselElement)
}

declare global {
  interface HTMLElementTagNameMap {
    'loom-carousel': LoomCarouselElement
    'loom-carousel-item': LoomCarouselItemElement
  }
}
