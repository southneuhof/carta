import '@ui-sdk/web/accordion'
import type { Orientation, SelectionMode } from '@southneuhof/loom-m3-core'
import { handleAccordionKeydown } from '@southneuhof/loom-m3-core/dom/accordion-keyboard'
import { chevronDown } from '@southneuhof/loom-m3-core/icons'
import { boolAttr, createIcon, defineElement, ensureRipple, enumAttr, optionalPart, reflectBool, reflectStr, setAttributes, slotPart, strAttr } from '../internal/dom.js'
import type { Slots } from '../internal/dom.js'
import { LoomOverlayAction } from '../internal/overlay.js'
import { direction, listenValue, LoomSdkPart, LoomSdkRoot, readList, sdkPart, writeList } from '../internal/sdk-part.js'

const types: readonly SelectionMode[] = ['single', 'multiple']
const orientations: readonly Orientation[] = ['horizontal', 'vertical']

export class LoomAccordionElement extends LoomSdkRoot<'ui-accordion'> {
  static override observedAttributes = ['value', 'default-value', 'type', 'orientation', 'disabled', 'collapsible', 'dir']
  protected readonly tag = 'ui-accordion'

  get type() { return enumAttr(this, 'type', types, 'single') }
  set type(value: SelectionMode) { reflectStr(this, 'type', value) }
  get orientation() { return enumAttr(this, 'orientation', orientations, 'vertical') }
  set orientation(value: Orientation) { reflectStr(this, 'orientation', value) }
  get disabled() { return boolAttr(this, 'disabled') }
  set disabled(value: boolean) { reflectBool(this, 'disabled', value) }
  get collapsible() { return boolAttr(this, 'collapsible', true) }
  set collapsible(value: boolean) { reflectBool(this, 'collapsible', value, true) }
  get value() {
    const values = this.sdk?.value ?? this.#values(this.getAttribute('value') ?? this.getAttribute('default-value'))
    return this.type === 'multiple' ? values : values[0]
  }
  set value(value: string | string[] | undefined) { reflectStr(this, 'value', writeList(value)) }
  get defaultValue() {
    const values = this.#values(this.getAttribute('default-value'))
    return this.type === 'multiple' ? values : values[0]
  }
  set defaultValue(value: string | string[] | undefined) { reflectStr(this, 'default-value', writeList(value)) }

  #values(value: string | null) {
    return this.type === 'multiple' ? readList(value) : value === null ? [] : [value]
  }

  protected override configure() {
    this.sdk.multiple = this.type === 'multiple'
    this.sdk.disabled = this.disabled
    this.sdk.collapsible = this.collapsible
    this.sdk.dataset.orientation = this.orientation
    reflectStr(this.sdk, 'dir', direction(this))
    this.sdk.defaultValue = this.#values(this.getAttribute('value') ?? this.getAttribute('default-value'))
  }

  protected override listen(signal: AbortSignal) {
    super.listen(signal)
    listenValue(this, this.sdk, signal, value => {
      const values = Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string') : []
      const model = this.type === 'multiple' ? values : values[0]
      this.reflectState('value', writeList(model) ?? null)
      return model
    })
    this.applyState('value', value => { this.sdk.value = this.#values(value) })
    this.addEventListener('keydown', event => {
      handleAccordionKeydown(event, this.sdk, { orientation: this.orientation, dir: direction(this) })
    }, { signal, capture: true })
  }
}

export class LoomAccordionItemElement extends LoomSdkPart<'ui-accordion-item'> {
  static override observedAttributes = ['value', 'disabled']
  protected readonly tag = 'ui-accordion-item'

  get value() { return strAttr(this, 'value') }
  set value(value: string | undefined) { reflectStr(this, 'value', value) }
  get disabled() { return boolAttr(this, 'disabled') }
  set disabled(value: boolean) { reflectBool(this, 'disabled', value) }

  protected override configure() {
    setAttributes(this.sdk, { value: this.value, disabled: this.disabled })
  }
}

export class LoomAccordionTriggerElement extends LoomOverlayAction<'ui-accordion-trigger'> {
  protected readonly tag = 'ui-accordion-trigger'

  protected override buttonContent(slots: Slots) {
    const doc = this.ownerDocument
    return [
      ...optionalPart(doc, 'span', 'accordion-trigger-leading', slots.named.get('leading'), { 'aria-hidden': true }),
      slotPart(doc, 'span', 'accordion-trigger-label', slots.default),
      slotPart(doc, 'span', 'accordion-trigger-icon',
        slots.named.get('icon') ?? [createIcon(chevronDown, { width: 24, height: 24 }, doc)], { 'aria-hidden': true }),
    ]
  }

  protected override mount() {
    const doc = this.ownerDocument
    this.replaceChildren(sdkPart(doc, 'ui-accordion-header', undefined, [
      slotPart(doc, 'h3', 'accordion-header', [this.sdk]),
    ]))
    ensureRipple(doc)
  }
}

export class LoomAccordionContentElement extends LoomSdkPart<'ui-accordion-panel'> {
  static override observedAttributes = ['force-mount']
  protected readonly tag = 'ui-accordion-panel'
  protected override get slotName() { return 'accordion-panel' }

  protected override render(slots: Slots) {
    this.sdk.hidden = true
    this.sdk.append(slotPart(this.ownerDocument, 'div', 'accordion-content', slots.default))
  }

  protected override configure() {
    reflectStr(this.sdk, 'keep-mounted', boolAttr(this, 'force-mount') ? '' : undefined)
  }
}

export function defineAccordionItem() { defineElement('loom-accordion-item', LoomAccordionItemElement) }

export function defineAccordionTrigger() { defineElement('loom-accordion-trigger', LoomAccordionTriggerElement) }

export function defineAccordionContent() { defineElement('loom-accordion-content', LoomAccordionContentElement) }

export function defineAccordion() {
  defineElement('loom-accordion', LoomAccordionElement)
  defineAccordionItem()
  defineAccordionTrigger()
  defineAccordionContent()
}

declare global {
  interface HTMLElementTagNameMap {
    'loom-accordion': LoomAccordionElement
    'loom-accordion-content': LoomAccordionContentElement
    'loom-accordion-item': LoomAccordionItemElement
    'loom-accordion-trigger': LoomAccordionTriggerElement
  }
}
