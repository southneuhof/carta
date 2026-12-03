import { installRipple } from '@southneuhof/loom-m3-core/dom/ripple'
import type { SvgIcon } from '@southneuhof/loom-m3-core/icons'

export interface Slots {
  default: Node[]
  named: Map<string, Element[]>
}

export function defineElement(tag: string, ctor: CustomElementConstructor) {
  if (typeof customElements !== 'undefined' && !customElements.get(tag)) customElements.define(tag, ctor)
}

export function collectSlots(host: HTMLElement): Slots {
  const slots: Slots = { default: [], named: new Map() }
  for (const node of host.childNodes) {
    const name = node instanceof Element ? node.getAttribute('slot') : null
    if (name && name !== 'default' && node instanceof Element) {
      const members = slots.named.get(name) ?? []
      members.push(node)
      slots.named.set(name, members)
    } else {
      slots.default.push(node)
    }
  }
  return slots
}

export function boolAttr(el: Element, name: string, fallback = false) {
  const value = el.getAttribute(name)
  return value === null ? fallback : value !== 'false'
}

export function strAttr(el: Element, name: string): string | undefined
export function strAttr(el: Element, name: string, fallback: string): string
export function strAttr(el: Element, name: string, fallback?: string) {
  return el.getAttribute(name) ?? fallback
}

export function enumAttr<T extends string>(el: Element, name: string, values: readonly T[], fallback: T): T {
  const value = el.getAttribute(name)
  return values.find(option => option === value) ?? fallback
}

export function numAttr(el: Element, name: string) {
  const source = el.getAttribute(name)
  const value = source?.trim() ? Number(source) : NaN
  return Number.isFinite(value) ? value : undefined
}

export function reflectBool(el: Element, name: string, value: boolean, fallback = false) {
  if (value === fallback) el.removeAttribute(name)
  else el.setAttribute(name, value ? '' : 'false')
}

export function reflectStr(el: Element, name: string, value: string | number | URL | null | undefined) {
  if (value == null) el.removeAttribute(name)
  else if (el.getAttribute(name) !== String(value)) el.setAttribute(name, String(value))
}

type Attributes = Record<string, string | number | boolean | URL | null | undefined>

export function setAttributes(el: Element, attributes: Attributes) {
  for (const [name, value] of Object.entries(attributes)) {
    const attribute = name === 'disabled' && typeof value === 'boolean' ? (value ? '' : undefined) : value
    reflectStr(el, name, typeof attribute === 'boolean' ? String(attribute) : attribute)
  }
}

export function slotPart<K extends keyof HTMLElementTagNameMap>(
  doc: Document, tag: K, name: string, nodes: readonly Node[], attributes: Attributes = {},
) {
  const part = doc.createElement(tag)
  setAttributes(part, { 'data-slot': name, ...attributes })
  part.append(...nodes)
  return part
}

export function optionalPart<K extends keyof HTMLElementTagNameMap>(
  doc: Document, tag: K, name: string, nodes?: readonly Node[], attributes?: Attributes,
) {
  return nodes?.length ? [slotPart(doc, tag, name, nodes, attributes)] : []
}

export function createIcon(icon: SvgIcon, attrs: Attributes = {}, doc = document) {
  const ns = 'http://www.w3.org/2000/svg'
  const svg = doc.createElementNS(ns, 'svg')
  const path = doc.createElementNS(ns, 'path')
  setAttributes(svg, { 'aria-hidden': true, ...icon.svg, ...attrs })
  setAttributes(path, { ...icon.path })
  svg.append(path)
  return svg
}

let id = 0

export function nextId(prefix: string) {
  return `${prefix}-${++id}`
}

export function dispatch(el: EventTarget, name: string, detail: unknown = null, options?: EventInit) {
  return el.dispatchEvent(new CustomEvent(name, { bubbles: true, composed: true, ...options, detail }))
}

export function ensureRipple(doc: Document) {
  installRipple(doc)
}

const HTMLElementBase = typeof HTMLElement === 'undefined' ? class {} as typeof HTMLElement : HTMLElement

export abstract class LoomElement extends HTMLElementBase {
  static observedAttributes: readonly string[] = []

  #initialized = false
  #events?: AbortController
  #slots?: Slots

  override get ariaLabel() { return this.getAttribute('aria-label') }
  override set ariaLabel(value: string | null) { reflectStr(this, 'aria-label', value) }

  connectedCallback() {
    const doc = this.ownerDocument
    const upgrade = () => {
      if (!this.#initialized) {
        this.#slots = collectSlots(this)
        this.#initialized = true
        this.setup(this.#slots)
        this.#upgradeProperties()
      }
      this.#sync()
    }

    if (!this.#initialized && !this.hasChildNodes() && doc.readyState === 'loading') {
      this.#events = new AbortController()
      doc.addEventListener('DOMContentLoaded', upgrade, { once: true, signal: this.#events.signal })
    } else {
      upgrade()
    }
  }

  disconnectedCallback() {
    this.#events?.abort()
  }

  attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null) {
    if (oldValue !== newValue && this.#initialized && this.isConnected) this.#sync()
  }

  #upgradeProperties() {
    for (const key of Reflect.ownKeys(this)) {
      let prototype: object | null = Object.getPrototypeOf(this)
      while (prototype) {
        const descriptor = Object.getOwnPropertyDescriptor(prototype, key)
        if (descriptor) {
          if (descriptor.set) {
            const value: unknown = Reflect.get(this, key)
            if (Reflect.deleteProperty(this, key)) Reflect.set(this, key, value)
          }
          break
        }
        prototype = Object.getPrototypeOf(prototype)
      }
    }
  }

  #sync() {
    this.#events?.abort()
    this.#events = new AbortController()
    this.sync(this.#events.signal)
  }

  protected abstract setup(slots: Slots): void
  protected abstract sync(signal: AbortSignal): void
}
