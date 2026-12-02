import { defineSdkSlots } from '../sdk-slots.js'
import { boolAttr, dispatch, LoomElement, reflectBool, reflectStr, setAttributes, strAttr } from './dom.js'
import type { Slots } from './dom.js'

type Tag = keyof HTMLElementTagNameMap

export function sdkPart<K extends Tag>(doc: Document, tag: K, slot?: string, nodes: readonly Node[] = []) {
  const part = doc.createElement(tag)
  if (slot) setAttributes(part, { 'data-slot': slot, 'data-loom-slot': slot })
  part.append(...nodes)
  return part
}

export function forward(host: HTMLElement, target: Element, attributes: readonly string[]) {
  for (const name of attributes) reflectStr(target, name, host.getAttribute(name))
}

export function rootSlots(root: HTMLElement) {
  defineSdkSlots()
  const wrapper = root.ownerDocument.createElement('loom-sdk-slots')
  wrapper.append(root)
  return wrapper
}

export abstract class LoomSdkPart<K extends Tag> extends LoomElement {
  protected abstract readonly tag: K
  protected sdk!: HTMLElementTagNameMap[K]

  protected get slotName() { return this.localName.slice(5) }

  protected setup(slots: Slots) {
    this.dataset.loomPart = ''
    this.sdk = sdkPart(this.ownerDocument, this.tag, this.slotName)
    this.render(slots)
    this.configure()
    this.mount()
  }

  protected render(slots: Slots) {
    this.sdk.append(...slots.default)
  }

  protected mount() { this.replaceChildren(this.sdk) }

  protected configure() {}

  protected sync(signal: AbortSignal) {
    this.configure()
    this.listen(signal)
  }

  protected listen(_signal: AbortSignal) {}
}

export abstract class LoomSdkRoot<K extends Tag> extends LoomSdkPart<K> {
  #applied = new Map<string, string | null>()
  #reflecting = false

  protected override mount() { this.replaceChildren(rootSlots(this.sdk)) }

  protected override listen(signal: AbortSignal) {
    const wrapper = this.sdk.parentElement?.localName === 'loom-sdk-slots' ? this.sdk.parentElement : this.sdk
    const project = () => {
      const nodes = Array.from(this.childNodes).filter(node => node !== wrapper)
      if (wrapper.parentNode !== this) {
        this.sdk.replaceChildren(...nodes)
        this.append(wrapper)
      } else if (nodes.length) {
        this.sdk.append(...nodes)
      }
    }
    project()
    const observer = new MutationObserver(project)
    observer.observe(this, { childList: true })
    signal.addEventListener('abort', () => observer.disconnect(), { once: true })
  }

  protected applyState(name: string, apply: (value: string | null) => void) {
    const value = this.getAttribute(name)
    if (this.#applied.has(name) ? this.#applied.get(name) !== value : value !== null) apply(value)
    this.#applied.set(name, value)
  }

  protected reflectState(name: string, value: string | null) {
    this.#applied.set(name, value)
    this.#reflecting = true
    try {
      reflectStr(this, name, value)
    } finally {
      this.#reflecting = false
    }
  }

  override attributeChangedCallback(name: string, previous: string | null, value: string | null) {
    if (!this.#reflecting) super.attributeChangedCallback(name, previous, value)
  }
}

type OpenTag = 'ui-dialog' | 'ui-popover' | 'ui-tooltip' | 'ui-menu' | 'ui-menu-sub' | 'ui-select' | 'ui-combobox'

export abstract class LoomOpenRoot<K extends OpenTag> extends LoomSdkRoot<K> {
  static override observedAttributes = ['open', 'default-open']
  get open() { return this.sdk?.open ?? boolAttr(this, 'open', this.defaultOpen) }
  set open(value: boolean) {
    reflectStr(this, 'open', value ? '' : this.defaultOpen ? 'false' : null)
  }
  get defaultOpen() { return boolAttr(this, 'default-open') }
  set defaultOpen(value: boolean) { reflectBool(this, 'default-open', value) }

  protected override configure() {
    this.sdk.defaultOpen = boolAttr(this, 'open', this.defaultOpen)
  }

  protected override listen(signal: AbortSignal) {
    super.listen(signal)
    listenOpen(this, this.sdk, signal, open => {
      this.reflectState('open', open ? '' : this.defaultOpen ? 'false' : null)
    })
    this.applyState('open', value => {
      const open = value !== null && value !== 'false'
      if (this.sdk.open !== open) this.sdk.open = open
    })
  }
}

export function listenOpen(
  host: HTMLElement, part: HTMLElement, signal: AbortSignal, reflect: (open: boolean) => void,
) {
  part.addEventListener('openchange', event => {
    if (event.target !== part || !(event instanceof CustomEvent) || typeof event.detail?.value !== 'boolean') return
    const open: boolean = event.detail.value
    queueMicrotask(() => {
      if (!event.defaultPrevented && host.isConnected) {
        reflect(open)
        dispatch(host, 'openchange', { open })
      }
    })
  }, { signal })
}

export function listenValue(
  host: HTMLElement, part: HTMLElement, signal: AbortSignal, reflect: (value: unknown) => unknown,
) {
  part.addEventListener('valuechange', event => {
    if (event.target !== part || !(event instanceof CustomEvent)) return
    queueMicrotask(() => {
      if (!event.defaultPrevented && host.isConnected) {
        dispatch(host, 'valuechange', { value: reflect(event.detail.value) })
      }
    })
  }, { signal })
}

export function readList(value: string | null) {
  if (value?.startsWith('[')) {
    try {
      const parsed: unknown = JSON.parse(value)
      if (Array.isArray(parsed) && parsed.every(item => typeof item === 'string')) return parsed
    } catch {}
  }
  return value?.split(',').map(item => item.trim()).filter(Boolean) ?? []
}

export function writeList(value: readonly string[] | string | undefined | null) {
  return typeof value === 'string' || value == null ? value : JSON.stringify(value)
}

export function direction(host: Element) {
  const value = strAttr(host, 'dir')
  return value === 'rtl' || value === 'ltr' ? value : undefined
}
