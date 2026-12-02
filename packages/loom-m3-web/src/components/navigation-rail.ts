import '@ui-sdk/web/dialog'
import type { NavigationRailAlignment } from '@southneuhof/loom-m3-core'
import { boolAttr, defineElement, dispatch, enumAttr, LoomElement, nextId, optionalPart, reflectBool, reflectStr, setAttributes, slotPart } from '../internal/dom.js'
import type { Slots } from '../internal/dom.js'
import { LoomNavigationItem } from '../internal/navigation-item.js'
import { rootSlots, sdkPart } from '../internal/sdk-part.js'

const toggleSelector = '[data-rail-toggle], [data-slot="navigation-rail-toggle"]'

export class LoomNavigationRailElement extends LoomElement {
  static override observedAttributes = ['expanded', 'align', 'modal', 'aria-label']
  #nav!: HTMLElement
  #trigger?: HTMLElementTagNameMap['ui-dialog-trigger']
  #dialog = this.ownerDocument.createElement('ui-dialog')
  #surface = sdkPart(this.ownerDocument, 'ui-dialog-content', 'dialog-content')
  #drawer = rootSlots(this.#dialog)

  get expanded() { return boolAttr(this, 'expanded') }
  set expanded(value: boolean) { reflectBool(this, 'expanded', value) }
  get align() { return enumAttr(this, 'align', ['top', 'center'], 'top') }
  set align(value: NavigationRailAlignment) { reflectStr(this, 'align', value) }
  get modal() { return boolAttr(this, 'modal') }
  set modal(value: boolean) { reflectBool(this, 'modal', value) }

  protected setup(slots: Slots) {
    const doc = this.ownerDocument
    this.#nav = slotPart(doc, 'nav', 'navigation-rail', [
      ...optionalPart(doc, 'div', 'navigation-rail-header', slots.named.get('header')),
      slotPart(doc, 'div', 'navigation-rail-items', slots.default),
      ...optionalPart(doc, 'div', 'navigation-rail-footer', slots.named.get('footer')),
    ], { id: nextId('loom-navigation-rail') })
    const trigger = slots.named.get('trigger')
    const backdrop = sdkPart(doc, 'ui-dialog-backdrop', 'dialog-overlay')
    backdrop.hidden = this.#surface.hidden = true
    this.#surface.dataset.variant = 'navigation-rail'
    this.#surface.finalFocus = 'trigger'
    this.#surface.keepMounted = true
    this.#dialog.modal = true
    this.#dialog.closeOnOutsidePress = true
    if (trigger) {
      this.#trigger = sdkPart(doc, 'ui-dialog-trigger', undefined, trigger)
      this.#dialog.append(this.#trigger)
    }
    this.#dialog.append(backdrop, this.#surface)
    this.replaceChildren(this.#nav)
  }

  protected sync(signal: AbortSignal) {
    const label = this.ariaLabel ?? 'Primary navigation'
    const wide = this.modal || this.expanded
    setAttributes(this.#nav, {
      'aria-label': label, 'data-align': this.align, 'data-expanded': wide ? '' : undefined,
      'data-modal': this.modal ? '' : undefined,
    })
    this.#surface.setAttribute('aria-label', label)
    if (this.modal) {
      if (this.#drawer.parentNode !== this) {
        this.#surface.append(this.#nav)
        this.#dialog.defaultOpen = this.expanded
        this.replaceChildren(this.#drawer)
      }
      this.#dialog.addEventListener('openchange', event => {
        if (event.target !== this.#dialog) return
        queueMicrotask(() => {
          if (!signal.aborted && !event.defaultPrevented) this.#changeExpanded(event.detail.value)
        })
      }, { signal })
      if (this.#dialog.open !== this.expanded) this.#dialog.open = this.expanded
    } else if (this.#nav.parentNode !== this) {
      this.replaceChildren(this.#nav)
    }

    for (const toggle of this.#nav.querySelectorAll(toggleSelector)) {
      setAttributes(toggle, { 'aria-controls': this.#nav.id, 'aria-expanded': this.expanded })
    }
    for (const item of this.#nav.querySelectorAll('loom-navigation-rail-item')) {
      if (item.closest('nav') === this.#nav) item.layoutBadge(wide)
    }
    this.#nav.addEventListener('click', event => {
      const toggle = event.target instanceof Element && event.target.closest(toggleSelector)
      if (!toggle || toggle.closest('nav') !== this.#nav || toggle.matches(':disabled, [aria-disabled="true"]') || event.defaultPrevented) return
      event.preventDefault()
      if (this.modal) this.#dialog.api.close()
      else this.#changeExpanded(!this.expanded)
    }, { signal })
  }

  #changeExpanded(expanded: boolean) {
    if (this.expanded === expanded) return
    this.expanded = expanded
    dispatch(this, 'expandedchange', { expanded })
  }
}

export class LoomNavigationRailItemElement extends LoomNavigationItem {
  protected readonly itemSlot = 'navigation-rail-item'

  protected override sync(signal: AbortSignal) {
    super.sync(signal)
    this.layoutBadge(Boolean(this.closest('[data-slot="navigation-rail"][data-expanded]:not([data-expanded="false"])')))
  }

  layoutBadge(expanded: boolean) {
    if (!this.badge) return
    this.badge.dataset.slot = expanded ? 'navigation-rail-item-badge' : 'navigation-rail-item-icon-badge'
    const parent = expanded ? this.action?.control : this.indicator
    if (parent && this.badge.parentNode !== parent) parent.append(this.badge)
  }
}

export function defineNavigationRailItem() { defineElement('loom-navigation-rail-item', LoomNavigationRailItemElement) }

export function defineNavigationRail() {
  defineNavigationRailItem()
  defineElement('loom-navigation-rail', LoomNavigationRailElement)
}

declare global {
  interface HTMLElementTagNameMap {
    'loom-navigation-rail': LoomNavigationRailElement
    'loom-navigation-rail-item': LoomNavigationRailItemElement
  }
}
