import '@ui-sdk/web/dialog'
import '@ui-sdk/web/popover'
import { bindDockedSearch, isDockedSearchInteraction } from '@southneuhof/loom-m3-core/dom/search-view'
import { shouldPreventSearchTriggerLink } from '@southneuhof/loom-m3-core/dom/search-bar'
import { arrowBack, search } from '@southneuhof/loom-m3-core/icons'
import type { SearchViewVariant } from '@southneuhof/loom-m3-core'
import { boolAttr, createIcon, defineElement, dispatch, ensureRipple, enumAttr, LoomElement, nextId, reflectBool, reflectStr, setAttributes, slotPart, strAttr } from '../internal/dom.js'
import type { Slots } from '../internal/dom.js'
import { rootSlots, sdkPart } from '../internal/sdk-part.js'
import { defineSearchBar } from './search-bar.js'

export class LoomSearchViewElement extends LoomElement {
  static override observedAttributes = [
    'value', 'open', 'variant', 'default-open', 'placeholder', 'aria-label', 'clearable', 'disabled', 'trigger-label', 'close-label',
  ]
  #id = nextId('loom-search-view')
  #bar = this.ownerDocument.createElement('loom-search-bar')
  #triggerNodes?: Element[]
  #results!: HTMLElement
  #resultLabel = this.ownerDocument.createElement('span')
  #root?: HTMLElementTagNameMap['ui-popover' | 'ui-dialog']
  #surface?: HTMLElementTagNameMap['ui-popover-content' | 'ui-dialog-content']
  #trigger?: HTMLElementTagNameMap['ui-popover-trigger' | 'ui-dialog-trigger']
  #anchor?: HTMLElement
  #close!: HTMLButtonElement
  #fallbackTrigger?: HTMLButtonElement
  #variant?: SearchViewVariant

  get value() { return this.#root ? this.#bar.value : strAttr(this, 'value', '') }
  set value(value: string) {
    if (this.#root) this.#bar.value = value
    else reflectStr(this, 'value', value)
  }
  get open() { return boolAttr(this, 'open', this.defaultOpen) }
  set open(value: boolean) { reflectBool(this, 'open', value, this.defaultOpen) }
  get variant() { return enumAttr(this, 'variant', ['docked', 'full-screen'], 'docked') }
  set variant(value: SearchViewVariant) { reflectStr(this, 'variant', value) }
  get defaultOpen() { return boolAttr(this, 'default-open') }
  set defaultOpen(value: boolean) { reflectBool(this, 'default-open', value) }
  get placeholder() { return strAttr(this, 'placeholder', 'Search') }
  set placeholder(value: string) { reflectStr(this, 'placeholder', value) }
  get clearable() { return boolAttr(this, 'clearable', true) }
  set clearable(value: boolean) { reflectBool(this, 'clearable', value, true) }
  get disabled() { return boolAttr(this, 'disabled') }
  set disabled(value: boolean) { reflectBool(this, 'disabled', value) }
  get triggerLabel() { return strAttr(this, 'trigger-label', 'Search') }
  set triggerLabel(value: string) { reflectStr(this, 'trigger-label', value) }
  get closeLabel() { return strAttr(this, 'close-label', 'Close search') }
  set closeLabel(value: string) { reflectStr(this, 'close-label', value) }

  protected setup(slots: Slots) {
    this.#triggerNodes = slots.named.get('trigger')
    this.#bar.append(...(slots.named.get('trailing') ?? []), ...(slots.named.get('clear-icon') ?? []))
    this.#results = slotPart(this.ownerDocument, 'div', 'search-view-results', slots.default, { id: `${this.#id}-results` })
    setAttributes(this.#resultLabel, { id: `${this.#id}-label`, hidden: '' })
    ensureRipple(this.ownerDocument)
  }

  #render() {
    const doc = this.ownerDocument
    const docked = this.variant === 'docked'
    const inline = docked && !this.#triggerNodes
    const overlay = doc.createElement(docked ? 'ui-popover' : 'ui-dialog')
    const surface = sdkPart(doc, docked ? 'ui-popover-content' : 'ui-dialog-content', docked ? 'popover-content' : 'dialog-content')
    const content = slotPart(doc, 'div', 'search-view', [this.#resultLabel, this.#results], { 'data-variant': this.variant })
    this.#close = slotPart(doc, 'button', 'search-view-close', [createIcon(arrowBack, { width: 24, height: 24 }, doc)], {
      type: 'button', 'data-m3-action': 'search-view-close', class: 'm3-state-layer m3-focus-ring',
    })
    this.#anchor = undefined
    this.#trigger = undefined
    this.#fallbackTrigger = undefined
    if (inline) {
      this.#close.dataset.searchViewDismiss = ''
      this.#anchor = slotPart(doc, 'div', '', [this.#bar, this.#close], { id: this.#id, 'data-search-anchor': '' })
      overlay.append(this.#anchor)
    } else {
      const close = sdkPart(doc, docked ? 'ui-popover-close' : 'ui-dialog-close', undefined, [this.#close])
      const header = slotPart(doc, 'div', 'search-view-header', [close, this.#bar])
      content.insertBefore(header, this.#results)
      const nodes = this.#triggerNodes ?? [this.#fallbackTrigger = slotPart(doc, 'button', 'search-view-trigger', [
        createIcon(search, { width: 24, height: 24 }, doc), doc.createTextNode(''),
      ], { type: 'button', 'data-m3-action': 'search-view-trigger', class: 'm3-state-layer m3-focus-ring' })]
      this.#trigger = sdkPart(doc, docked ? 'ui-popover-trigger' : 'ui-dialog-trigger', undefined, nodes)
      this.#trigger.dataset.searchViewTrigger = ''
      overlay.append(this.#trigger)
    }

    setAttributes(surface, {
      'data-search-view-frame': this.variant, 'data-search-view-inline': inline ? '' : undefined,
      'data-variant': docked ? undefined : 'fullscreen', 'aria-labelledby': this.#resultLabel.id,
      'initial-focus': inline ? 'none' : '[data-slot="search-bar-input"]', 'final-focus': inline ? 'none' : 'trigger',
    })
    surface.hidden = true
    surface.keepMounted = true
    if (docked) {
      setAttributes(surface, { align: 'start', 'side-offset': 4 })
      if (inline) {
        surface.id = this.#results.id + '-surface'
        surface.setAttribute('anchor', '#' + this.#id)
      }
      surface.dataset.menuShadow = ''
      surface.append(slotPart(doc, 'div', '', [slotPart(doc, 'div', '', [content], { 'data-menu-surface': '' })], { 'data-menu-reveal': '' }))
    } else surface.append(content)
    overlay.modal = !docked
    overlay.defaultOpen = this.open && !this.disabled
    overlay.append(surface)
    this.#root = overlay
    this.#surface = surface
    this.#variant = this.variant
    this.replaceChildren(rootSlots(overlay))
  }

  protected sync(signal: AbortSignal) {
    if (this.#variant !== this.variant) this.#render()
    const root = this.#root
    const surface = this.#surface
    if (!root || !surface) return
    const label = this.ariaLabel ?? 'Search'
    setAttributes(this.#bar, { 'aria-label': label, placeholder: this.placeholder, clearable: this.clearable, disabled: this.disabled, value: this.getAttribute('value') })
    reflectStr(this.#bar.querySelector('input') ?? this.#bar, 'aria-controls', this.#anchor ? surface.id : undefined)
    surface.setAttribute('aria-label', label)
    this.#resultLabel.textContent = label
    this.#close.setAttribute('aria-label', this.closeLabel)
    if (this.#fallbackTrigger) {
      this.#fallbackTrigger.lastChild!.textContent = this.triggerLabel
      this.#fallbackTrigger.disabled = this.disabled
    }
    if (this.#trigger) {
      this.#trigger.disabled = this.disabled
      this.#trigger.addEventListener('click', event => {
        if (shouldPreventSearchTriggerLink(event)) event.preventDefault()
      }, { signal })
    }
    const anchor = this.#anchor
    anchor?.toggleAttribute('data-search-open', this.open && !this.disabled)
    if (anchor) {
      const cleanup = bindDockedSearch(anchor, open => {
        if (root.open !== open) root.api.setOpen(open)
      })
      if (cleanup) signal.addEventListener('abort', cleanup, { once: true })
    }
    root.addEventListener('openchange', event => {
      if (event.target !== root || !(event instanceof CustomEvent)) return
      const { value: open, reason, event: source } = event.detail
      if (open && this.disabled || !open && isDockedSearchInteraction(anchor ?? null, reason, source)) event.preventDefault()
      event.stopPropagation()
      queueMicrotask(() => {
        if (signal.aborted || event.defaultPrevented) return
        this.open = open
        dispatch(this, 'openchange', { open })
      })
    }, { signal })
    const open = this.open && !this.disabled
    if (root.open !== open) root.open = open
    this.#bar.addEventListener('valuechange', event => {
      event.stopPropagation()
      dispatch(this, 'valuechange', { value: this.value })
    }, { signal })
    this.#bar.addEventListener('search', event => {
      event.stopPropagation()
      dispatch(this, 'search', { value: this.value })
    }, { signal })
  }
}

export function defineSearchView() {
  defineSearchBar()
  defineElement('loom-search-view', LoomSearchViewElement)
}

declare global {
  interface HTMLElementTagNameMap {
    'loom-search-view': LoomSearchViewElement
  }
}
