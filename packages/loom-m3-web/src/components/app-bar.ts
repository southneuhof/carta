import { bindAppBarScroll } from '@southneuhof/loom-m3-core/dom/app-bar'
import type { AppBarVariant } from '@southneuhof/loom-m3-core'
import { defineElement, enumAttr, LoomElement, optionalPart, reflectStr, slotPart } from '../internal/dom.js'
import type { Slots } from '../internal/dom.js'

const variants: readonly AppBarVariant[] = ['small', 'center-aligned', 'medium-flexible', 'large-flexible', 'search']

export class LoomAppBarElement extends LoomElement {
  static override observedAttributes = ['variant', 'title', 'subtitle']
  #bar!: HTMLElement
  #heading!: HTMLElement
  #title!: HTMLElement
  #subtitle!: HTMLElement
  #search?: HTMLElement
  #titleText?: Text
  #subtitleText?: Text

  get variant() { return enumAttr(this, 'variant', variants, 'small') }
  set variant(value: AppBarVariant) { reflectStr(this, 'variant', value) }
  override get title() { return this.getAttribute('title') ?? '' }
  override set title(value: string) { reflectStr(this, 'title', value) }
  get subtitle() { return this.getAttribute('subtitle') ?? '' }
  set subtitle(value: string) { reflectStr(this, 'subtitle', value) }

  protected setup(slots: Slots) {
    const doc = this.ownerDocument
    this.#search = optionalPart(doc, 'div', 'app-bar-search', slots.named.get('search'))[0]
    this.#title = slotPart(doc, 'div', 'app-bar-title', slots.named.get('title') ?? [this.#titleText = doc.createTextNode('')])
    this.#subtitle = slotPart(doc, 'div', 'app-bar-subtitle', slots.named.get('subtitle') ?? [this.#subtitleText = doc.createTextNode('')])
    this.#heading = slotPart(doc, 'div', 'app-bar-heading', [this.#title, this.#subtitle])
    this.#bar = slotPart(doc, 'header', 'app-bar', [
      ...optionalPart(doc, 'div', 'app-bar-navigation', slots.named.get('navigation')),
      this.#heading,
      ...optionalPart(doc, 'div', 'app-bar-actions', slots.named.get('actions')),
    ])
    this.replaceChildren(this.#bar)
  }

  protected sync(signal: AbortSignal) {
    this.#bar.dataset.variant = this.variant
    if (this.#titleText) this.#titleText.data = this.title
    if (this.#subtitleText) this.#subtitleText.data = this.subtitle
    this.#title.hidden = Boolean(this.#titleText && !this.title)
    this.#subtitle.hidden = Boolean(this.#subtitleText && !this.subtitle)
    if (this.#search) {
      if (this.variant === 'search' && this.#heading.parentNode) this.#heading.replaceWith(this.#search)
      else if (this.variant !== 'search' && this.#search.parentNode) this.#search.replaceWith(this.#heading)
    }
    if (typeof ResizeObserver !== 'undefined') signal.addEventListener('abort', bindAppBarScroll(this.#bar), { once: true })
  }
}

export function defineAppBar() { defineElement('loom-app-bar', LoomAppBarElement) }

declare global {
  interface HTMLElementTagNameMap {
    'loom-app-bar': LoomAppBarElement
  }
}
