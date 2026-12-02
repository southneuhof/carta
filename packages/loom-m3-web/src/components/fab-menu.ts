import type { FabMenuColor } from '@southneuhof/loom-m3-core'
import { add, close } from '@southneuhof/loom-m3-core/icons'
import { boolAttr, createIcon, defineElement, dispatch, ensureRipple, enumAttr, LoomElement, nextId, optionalPart, reflectBool, reflectStr, slotPart, strAttr } from '../internal/dom.js'
import type { Slots } from '../internal/dom.js'

const colors: readonly FabMenuColor[] = ['primary', 'secondary', 'tertiary']
const openMenus = new Set<LoomFabMenuElement>()
const installed = new WeakSet<Document>()
const legacyItemSelector = 'button:not([data-loom-control]):is([data-m3-action="fab-menu-item"], [data-slot="fab-menu-item"]:not([data-m3-action]))'

export class LoomFabMenuElement extends LoomElement {
  static override observedAttributes = ['open', 'color', 'aria-label', 'close-aria-label']
  #legacy = false
  #trigger?: HTMLButtonElement
  #list?: HTMLElement

  get open() { return this.#legacy ? openMenus.has(this) : boolAttr(this, 'open') }
  set open(value: boolean) {
    if (this.#legacy) this.#render(value)
    else reflectBool(this, 'open', value)
  }
  get color() { return enumAttr(this, this.#legacy && !this.hasAttribute('color') ? 'data-color' : 'color', colors, 'primary') }
  set color(value: FabMenuColor) { reflectStr(this, 'color', value) }
  get closeAriaLabel() { return strAttr(this, 'close-aria-label', this.dataset.closeLabel ?? 'Close actions') }
  set closeAriaLabel(value: string) { reflectStr(this, 'close-aria-label', value) }

  override attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null) {
    if (this.#legacy && name === 'open' && oldValue !== newValue) this.#render(boolAttr(this, 'open'))
    super.attributeChangedCallback(name, oldValue, newValue)
  }

  override disconnectedCallback() {
    openMenus.delete(this)
    super.disconnectedCallback()
  }

  close(restoreFocus = false) {
    this.#setOpen(false)
    if (restoreFocus) this.#trigger?.focus()
  }

  protected setup(slots: Slots) {
    const doc = this.ownerDocument
    this.#trigger = this.querySelector<HTMLButtonElement>(
      ':scope > button:is([data-m3-action="fab-menu-trigger"], [data-slot="fab-menu-trigger"]:not([data-m3-action]))',
    ) ?? undefined
    this.#list = this.querySelector<HTMLElement>(':scope > [data-slot="fab-menu-list"]') ?? undefined
    this.#legacy = Boolean(this.#trigger && this.#list)
    if (this.#legacy) return

    const icon = (name: string, slot: string, fallback: typeof add) => {
      const part = doc.createElement('span')
      part.dataset.fabIcon = name
      part.setAttribute('aria-hidden', 'true')
      part.append(...(slots.named.get(slot) ?? [
        createIcon(fallback, { 'data-slot': `fab-menu-${name}`, width: 24, height: 24 }, doc),
      ]))
      return part
    }
    const listId = nextId('loom-fab-menu')
    this.#trigger = slotPart(doc, 'button', 'fab-menu-trigger', [icon('add', 'icon', add), icon('close', 'close-icon', close)], {
      type: 'button', 'data-m3-action': 'fab-menu-trigger', 'aria-controls': listId,
    })
    this.#list = slotPart(doc, 'div', 'fab-menu-list', slots.default, { id: listId, role: 'group' })
    this.dataset.slot = 'fab-menu'
    this.append(this.#trigger, this.#list)
    ensureRipple(doc)
  }

  protected sync(signal: AbortSignal) {
    if (!this.#legacy || this.hasAttribute('color')) this.dataset.color = this.color
    if (!this.#legacy) installFabMenu(this.ownerDocument)
    this.#render(this.#legacy ? this.dataset.state === 'open' : this.open)
    this.#trigger?.addEventListener('click', () => {
      this.#setOpen(!this.open)
      if (this.open && !this.#legacy) this.#trigger?.focus()
    }, { signal })
    this.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || !this.open || (!this.#legacy && event.defaultPrevented)) return
      event.preventDefault()
      event.stopPropagation()
      this.close(true)
    }, { signal })
    this.#list?.addEventListener('click', event => {
      if (!(event.target instanceof Element)) return
      const item = event.target.closest(legacyItemSelector)
      if (!item || item.closest('loom-fab-menu') !== this || item.matches(':disabled, [aria-disabled="true"]')) return
      if (dispatch(item, 'select', undefined, { composed: false, cancelable: true })) this.close(true)
    }, { signal })
  }

  #setOpen(open: boolean) {
    if (open === this.open) return
    this.open = open
    if (this.#legacy) dispatch(this, 'openchange', { value: open }, { bubbles: false, composed: false })
    else dispatch(this, 'openchange', { open })
  }

  #render(open: boolean) {
    if (!this.#list || !this.#trigger) return
    if (open && this.isConnected) openMenus.add(this)
    else openMenus.delete(this)
    const state = open ? 'open' : 'closed'
    const label = this.ariaLabel ?? (this.#legacy ? this.#list.getAttribute('aria-label') ?? '' : 'Actions')
    this.dataset.state = this.#trigger.dataset.state = state
    this.#trigger.setAttribute('aria-expanded', String(open))
    this.#trigger.setAttribute('aria-label', open ? this.closeAriaLabel : label)
    if (!this.#legacy) this.#list.setAttribute('aria-label', label)
    this.#list.hidden = !open
  }
}

export class LoomFabMenuItemElement extends LoomElement {
  static override observedAttributes = ['disabled', 'aria-label']
  #button?: HTMLButtonElement

  get disabled() { return boolAttr(this, 'disabled') }
  set disabled(value: boolean) { reflectBool(this, 'disabled', value) }

  override focus(options?: FocusOptions) { this.#button?.focus(options) }
  override click() { this.#button?.click() }

  protected setup(slots: Slots) {
    const doc = this.ownerDocument
    this.#button = slotPart(doc, 'button', 'fab-menu-item', [
      ...optionalPart(doc, 'span', 'fab-menu-item-icon', slots.named.get('icon'), { 'aria-hidden': true }),
      ...slots.default,
    ], { type: 'button', 'data-m3-action': 'fab-menu-item', 'data-loom-control': '' })
    this.append(this.#button)
    ensureRipple(doc)
  }

  protected sync(signal: AbortSignal) {
    if (!this.#button) return
    this.#button.disabled = this.disabled
    this.#button.toggleAttribute('data-disabled', this.disabled)
    reflectStr(this.#button, 'aria-label', this.ariaLabel)
    this.#button.addEventListener('click', event => {
      if (this.disabled || event.defaultPrevented) return
      const menu = this.closest('loom-fab-menu')
      if (dispatch(this, 'select', undefined, { cancelable: true }) && menu instanceof LoomFabMenuElement) {
        menu.close(true)
      }
    }, { signal })
  }
}

export function defineFabMenuItem() {
  defineElement('loom-fab-menu-item', LoomFabMenuItemElement)
}

export function defineFabMenu() {
  defineFabMenuItem()
  defineElement('loom-fab-menu', LoomFabMenuElement)
}

export function installFabMenu(root = document) {
  if (installed.has(root)) return
  installed.add(root)

  root.addEventListener('click', event => {
    const path = event.composedPath()
    for (const menu of openMenus) {
      if (menu.ownerDocument === root && !path.includes(menu)) menu.close()
    }
  }, true)
}

declare global {
  interface HTMLElementTagNameMap {
    'loom-fab-menu': LoomFabMenuElement
    'loom-fab-menu-item': LoomFabMenuItemElement
  }
}
