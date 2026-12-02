import '@ui-sdk/web/tabs'
import type { Orientation, TabsVariant } from '@southneuhof/loom-m3-core'
import { boolAttr, defineElement, ensureRipple, enumAttr, reflectBool, reflectStr } from '../internal/dom.js'
import type { Slots } from '../internal/dom.js'
import { KeyedAttribute, valueKey } from '../internal/keyed-value.js'
import { LoomOverlayAction } from '../internal/overlay.js'
import { direction, listenValue, LoomSdkPart, LoomSdkRoot, sdkPart } from '../internal/sdk-part.js'
import { installTabsScroll } from '../tabs-scroll.js'

const variants: readonly TabsVariant[] = ['primary', 'secondary']
const orientations: readonly Orientation[] = ['horizontal', 'vertical']
type TabValue = string | number

function tabValue(key: unknown): TabValue | undefined {
  if (typeof key !== 'string') return undefined
  return key.startsWith('number:') ? Number(key.slice(7)) : key.slice(7)
}

const activationModes: readonly ('automatic' | 'manual')[] = ['automatic', 'manual']

export class LoomTabsElement extends LoomSdkRoot<'ui-tabs'> {
  static override observedAttributes = ['value', 'default-value', 'variant', 'orientation', 'activation-mode', 'dir']
  protected readonly tag = 'ui-tabs'
  #value = new KeyedAttribute<number>(this, 'value')
  #default = new KeyedAttribute<number>(this, 'default-value')

  get value() { return this.sdk ? tabValue(this.sdk.value) : this.#value.value ?? this.defaultValue }
  set value(value: TabValue | undefined) {
    this.#value.set(value, source => this.reflectState('value', source))
    if (this.sdk) this.sdk.value = valueKey(value) ?? null
  }
  get defaultValue() { return this.#default.value }
  set defaultValue(value: TabValue | undefined) { this.#default.set(value) }
  get variant() { return enumAttr(this, 'variant', variants, 'primary') }
  set variant(value: TabsVariant) { reflectStr(this, 'variant', value) }
  get orientation() { return enumAttr(this, 'orientation', orientations, 'horizontal') }
  set orientation(value: Orientation) { reflectStr(this, 'orientation', value) }
  get activationMode() { return enumAttr(this, 'activation-mode', activationModes, 'automatic') }
  set activationMode(value: typeof activationModes[number]) { reflectStr(this, 'activation-mode', value) }

  protected override configure() {
    this.sdk.defaultValue = valueKey(this.#value.value ?? this.defaultValue)
    this.sdk.dataset.variant = this.variant
    this.sdk.orientation = this.orientation
    this.sdk.activation = this.activationMode
    reflectStr(this.sdk, 'dir', direction(this))
  }

  protected override listen(signal: AbortSignal) {
    super.listen(signal)
    listenValue(this, this.sdk, signal, value => {
      const selected = tabValue(value)
      this.#value.set(selected, source => this.reflectState('value', source))
      return selected
    })
    this.applyState('value', () => { this.sdk.value = valueKey(this.#value.value) ?? null })
  }
}

export class LoomTabsListElement extends LoomSdkPart<'ui-tabs-list'> {
  static override observedAttributes = ['loop', 'scrollable', 'aria-label']
  protected readonly tag = 'ui-tabs-list'

  get loop() { return boolAttr(this, 'loop', true) }
  set loop(value: boolean) { reflectBool(this, 'loop', value, true) }
  get scrollable() { return boolAttr(this, 'scrollable') }
  set scrollable(value: boolean) { reflectBool(this, 'scrollable', value) }

  protected override render(slots: Slots) {
    super.render(slots)
    const indicator = sdkPart(this.ownerDocument, 'ui-tabs-indicator', 'tabs-indicator')
    indicator.setAttribute('aria-hidden', 'true')
    this.sdk.append(indicator)
    installTabsScroll(this.ownerDocument)
  }

  protected override configure() {
    this.sdk.toggleAttribute('data-scrollable', this.scrollable)
    reflectStr(this.sdk, 'aria-label', this.ariaLabel)
  }

  protected override listen() {
    const tabs = this.closest('ui-tabs')
    if (tabs) tabs.loop = this.loop
  }
}

export class LoomTabsTriggerElement extends LoomOverlayAction<'ui-tabs-tab'> {
  static override observedAttributes = [...LoomOverlayAction.observedAttributes, 'value']
  protected readonly tag = 'ui-tabs-tab'

  #value = new KeyedAttribute<number>(this, 'value')

  get value() { return this.#value.value }
  set value(value: TabValue | undefined) {
    this.#value.set(value)
    if (this.sdk) reflectStr(this.sdk, 'value', valueKey(value))
  }

  protected override buttonContent(slots: Slots) {
    const icon = slots.named.get('icon')
    if (!icon) return slots.default
    const part = sdkPart(this.ownerDocument, 'ui-tabs-tab-icon', 'tabs-trigger-icon', icon)
    part.setAttribute('aria-hidden', 'true')
    return [part, ...slots.default]
  }

  protected override configure() {
    super.configure()
    reflectStr(this.sdk, 'value', valueKey(this.value))
    ensureRipple(this.ownerDocument)
  }
}

export class LoomTabsContentElement extends LoomSdkPart<'ui-tabs-panel'> {
  static override observedAttributes = ['value', 'force-mount']
  protected readonly tag = 'ui-tabs-panel'

  #value = new KeyedAttribute<number>(this, 'value')

  get value() { return this.#value.value }
  set value(value: TabValue | undefined) {
    this.#value.set(value)
    if (this.sdk) reflectStr(this.sdk, 'value', valueKey(value))
  }

  protected override render(slots: Slots) {
    this.sdk.hidden = true
    super.render(slots)
  }

  protected override configure() {
    reflectStr(this.sdk, 'value', valueKey(this.value))
    reflectStr(this.sdk, 'keep-mounted', boolAttr(this, 'force-mount') ? '' : undefined)
  }
}

export function defineTabsList() { defineElement('loom-tabs-list', LoomTabsListElement) }

export function defineTabsTrigger() { defineElement('loom-tabs-trigger', LoomTabsTriggerElement) }

export function defineTabsContent() { defineElement('loom-tabs-content', LoomTabsContentElement) }

export function defineTabs() {
  defineElement('loom-tabs', LoomTabsElement)
  defineTabsList()
  defineTabsTrigger()
  defineTabsContent()
}

declare global {
  interface HTMLElementTagNameMap {
    'loom-tabs': LoomTabsElement
    'loom-tabs-content': LoomTabsContentElement
    'loom-tabs-list': LoomTabsListElement
    'loom-tabs-trigger': LoomTabsTriggerElement
  }
}
