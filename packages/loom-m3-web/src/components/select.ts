import '@ui-sdk/web/select'
import { resolveFieldState, SELECT_SIDE_OFFSET } from '@southneuhof/loom-m3-core/contracts'
import type { FieldVariant } from '@southneuhof/loom-m3-core'
import { check, chevronDown } from '@southneuhof/loom-m3-core/icons'
import { LoomChoiceItem, LoomChoiceRoot } from '../internal/choice.js'
import { boolAttr, createIcon, defineElement, ensureRipple, enumAttr, nextId, reflectBool, reflectStr, setAttributes, slotPart, strAttr } from '../internal/dom.js'
import type { Slots } from '../internal/dom.js'
import { LoomMenuSurface } from '../internal/menu-surface.js'
import { LoomOverlayAction } from '../internal/overlay.js'
import { LoomSdkPart, sdkPart } from '../internal/sdk-part.js'

const variants: readonly FieldVariant[] = ['filled', 'outlined']

export class LoomSelectElement extends LoomChoiceRoot<'ui-select', string | string[] | undefined> {
  protected readonly tag = 'ui-select'

  protected normalizeValue(value: unknown) {
    const values = Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') :
      typeof value === 'string' ? [value] : []
    return this.multiple ? values : values[0]
  }
}

export class LoomSelectTriggerElement extends LoomOverlayAction<'ui-select-trigger'> {
  static override observedAttributes = [...LoomOverlayAction.observedAttributes, 'variant', 'label', 'placeholder', 'supporting-text', 'error-text', 'error', 'aria-invalid']
  protected readonly tag = 'ui-select-trigger'
  #container!: HTMLElement
  #notch!: HTMLElement
  #outline!: HTMLElement
  #line!: HTMLElement
  #label!: HTMLLabelElement
  #support!: HTMLElement
  #value?: HTMLElement
  #id = nextId('loom-select-trigger')

  get variant() { return enumAttr(this, 'variant', variants, 'outlined') }
  set variant(value: FieldVariant) { reflectStr(this, 'variant', value) }
  get label() { return strAttr(this, 'label') }
  set label(value: string | undefined) { reflectStr(this, 'label', value) }
  get placeholder() { return strAttr(this, 'placeholder') }
  set placeholder(value: string | undefined) { reflectStr(this, 'placeholder', value) }
  get supportingText() { return strAttr(this, 'supporting-text') }
  set supportingText(value: string | undefined) { reflectStr(this, 'supporting-text', value) }
  get errorText() { return strAttr(this, 'error-text') }
  set errorText(value: string | undefined) { reflectStr(this, 'error-text', value) }
  get error() { return boolAttr(this, 'error') }
  set error(value: boolean) { reflectBool(this, 'error', value) }

  protected override buttonContent(slots: Slots) {
    const doc = this.ownerDocument
    const nodes = slots.default.some(node => node instanceof Element || node.textContent?.trim())
      ? slots.default : [this.#value = sdkPart(doc, 'ui-select-value', 'select-value')]
    return [...nodes, slotPart(doc, 'span', 'select-trigger-icon',
      slots.named.get('trailing-icon') ?? [createIcon(chevronDown, { 'data-slot': 'select-chevron', width: 24, height: 24 }, doc)],
      { 'aria-hidden': true })]
  }

  protected override render(slots: Slots) {
    super.render(slots)
    const doc = this.ownerDocument
    this.#notch = slotPart(doc, 'legend', 'select-notch', [])
    this.#outline = slotPart(doc, 'fieldset', 'select-outline', [this.#notch], { 'aria-hidden': true })
    this.#line = slotPart(doc, 'span', 'select-indicator', [], { 'aria-hidden': true })
    this.#label = slotPart(doc, 'label', 'select-label-field', [], { id: `${this.#id}-label`, for: this.#id })
    this.#support = slotPart(doc, 'div', 'select-supporting', [], { id: `${this.#id}-supporting` })
    this.#container = slotPart(doc, 'div', 'select-trigger-container', [this.sdk])
    this.dataset.slot = 'select-field'
    this.removeAttribute('data-loom-part')
    if (this.control) this.control.id = this.#id
  }

  protected override mount() { this.replaceChildren(this.#container, ...(this.#support.textContent ? [this.#support] : [])) }

  protected override configure() {
    super.configure()
    const control = this.control
    if (!control) return
    this.dataset.variant = this.variant
    const chrome = this.variant === 'filled' ? this.#line : this.#outline
    const oldChrome = this.#container.querySelector('fieldset, [data-slot="select-indicator"]')
    if (oldChrome && oldChrome !== chrome) oldChrome.replaceWith(chrome)
    else if (!oldChrome) this.#container.prepend(chrome)
    if (this.label) {
      this.#label.textContent = this.label
      this.#notch.textContent = this.label
      if (!this.#label.parentNode) chrome.after(this.#label)
    } else {
      this.#label.remove()
      this.#notch.textContent = ''
    }
    if (this.#value) reflectStr(this.#value, 'placeholder', this.placeholder)
    const field = resolveFieldState({
      supportingText: this.supportingText, errorText: this.errorText, error: this.error,
      supportingId: this.#support.id, ariaInvalid: this.ariaInvalid, ariaDescribedBy: strAttr(this, 'aria-describedby'),
      placeholder: this.placeholder,
    })
    this.toggleAttribute('data-invalid', field.invalid)
    this.toggleAttribute('data-floated', field.floated)
    setAttributes(control, {
      'aria-labelledby': this.getAttribute('aria-labelledby') ?? (!this.ariaLabel && this.label ? this.#label.id : undefined),
      'aria-describedby': field.describedBy, 'aria-invalid': field.ariaInvalid,
    })
    this.#support.textContent = field.supporting ?? ''
    if (field.supporting && !this.#support.parentNode) this.append(this.#support)
    if (!field.supporting) this.#support.remove()
  }
}

export class LoomSelectValueElement extends LoomSdkPart<'ui-select-value'> {
  static override observedAttributes = ['placeholder']
  protected readonly tag = 'ui-select-value'

  get placeholder() { return strAttr(this, 'placeholder') }
  set placeholder(value: string | undefined) { reflectStr(this, 'placeholder', value) }

  protected override render(slots: Slots) {
    if (slots.default.some(node => node instanceof Element || node.textContent?.trim())) super.render(slots)
  }

  protected override configure() { reflectStr(this.sdk, 'placeholder', this.placeholder) }
}

export class LoomSelectContentElement extends LoomMenuSurface<'ui-select-content'> {
  protected readonly tag = 'ui-select-content'
  protected readonly offset = SELECT_SIDE_OFFSET
  protected override readonly defaultSide = 'bottom'
  protected override readonly defaultAlign = 'start'
  protected override readonly widthMode = 'exact'
  protected override readonly viewportSlot = 'select-viewport'
  protected override readonly triggerSelector = '[data-slot="select-trigger"]'
}

export class LoomSelectItemElement extends LoomChoiceItem<'ui-select-item'> {
  protected readonly tag = 'ui-select-item'

  get value() { return strAttr(this, 'value') }
  set value(value: string | undefined) { reflectStr(this, 'value', value) }

  protected override configure() {
    super.configure()
    reflectStr(this.sdk, 'value', this.value)
  }

  protected override render(slots: Slots) {
    const doc = this.ownerDocument
    this.sdk.append(
      sdkPart(doc, 'ui-select-item-text', 'select-item-text', slots.default),
      sdkPart(doc, 'ui-select-item-indicator', 'select-item-indicator',
        slots.named.get('indicator') ?? [createIcon(check, { 'data-slot': 'select-item-check', width: 20, height: 20 }, doc)]),
    )
    ensureRipple(doc)
  }
}

export class LoomSelectGroupElement extends LoomSdkPart<'ui-select-group'> { protected readonly tag = 'ui-select-group' }
export class LoomSelectLabelElement extends LoomSdkPart<'ui-select-group-label'> { protected readonly tag = 'ui-select-group-label' }
export class LoomSelectSeparatorElement extends LoomSdkPart<'ui-select-separator'> { protected readonly tag = 'ui-select-separator' }

export function defineSelectTrigger() { defineElement('loom-select-trigger', LoomSelectTriggerElement) }
export function defineSelectValue() { defineElement('loom-select-value', LoomSelectValueElement) }
export function defineSelectContent() { defineElement('loom-select-content', LoomSelectContentElement) }
export function defineSelectGroup() { defineElement('loom-select-group', LoomSelectGroupElement) }
export function defineSelectLabel() { defineElement('loom-select-label', LoomSelectLabelElement) }
export function defineSelectItem() { defineElement('loom-select-item', LoomSelectItemElement) }
export function defineSelectSeparator() { defineElement('loom-select-separator', LoomSelectSeparatorElement) }

export function defineSelect() {
  defineElement('loom-select', LoomSelectElement)
  defineSelectTrigger()
  defineSelectValue()
  defineSelectContent()
  defineSelectGroup()
  defineSelectLabel()
  defineSelectItem()
  defineSelectSeparator()
}

declare global {
  interface HTMLElementTagNameMap {
    'loom-select': LoomSelectElement
    'loom-select-content': LoomSelectContentElement
    'loom-select-group': LoomSelectGroupElement
    'loom-select-item': LoomSelectItemElement
    'loom-select-label': LoomSelectLabelElement
    'loom-select-separator': LoomSelectSeparatorElement
    'loom-select-trigger': LoomSelectTriggerElement
    'loom-select-value': LoomSelectValueElement
  }
}
