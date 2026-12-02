import '@ui-sdk/web/combobox'
import { SELECT_SIDE_OFFSET } from '@southneuhof/loom-m3-core/contracts'
import type { FieldVariant } from '@southneuhof/loom-m3-core'
import { check, chevronDown, close } from '@southneuhof/loom-m3-core/icons'
import { LoomChoiceItem, LoomChoiceRoot } from '../internal/choice.js'
import { bindComboboxBehavior } from '../internal/combobox-behavior.js'
import { boolAttr, createIcon, defineElement, dispatch, ensureRipple, enumAttr, reflectBool, reflectStr, setAttributes, slotPart, strAttr } from '../internal/dom.js'
import type { Slots } from '../internal/dom.js'
import { valueKey } from '../internal/keyed-value.js'
import { LoomMenuSurface } from '../internal/menu-surface.js'
import { LoomOverlayAction } from '../internal/overlay.js'
import { LoomSdkPart, sdkPart } from '../internal/sdk-part.js'

const variants: readonly FieldVariant[] = ['filled', 'outlined']

function comboboxKey(value: unknown) {
  if (!value || typeof value !== 'object') return String(value ?? '')
  const id = 'value' in value ? value.value : 'id' in value ? value.id : undefined
  return id != null && typeof id !== 'object' ? String(id) : valueKey(value) ?? ''
}

export class LoomComboboxElement extends LoomChoiceRoot<'ui-combobox', unknown> {
  static override observedAttributes = [
    ...LoomChoiceRoot.observedAttributes, 'ignore-filter', 'open-on-focus', 'open-on-click',
    'reset-search-term-on-blur', 'reset-search-term-on-select', 'reset-model-value-on-clear',
  ]
  protected readonly tag = 'ui-combobox'

  get ignoreFilter() { return boolAttr(this, 'ignore-filter') }
  set ignoreFilter(value: boolean) { reflectBool(this, 'ignore-filter', value) }
  get openOnFocus() { return boolAttr(this, 'open-on-focus') }
  set openOnFocus(value: boolean) { reflectBool(this, 'open-on-focus', value) }
  get openOnClick() { return boolAttr(this, 'open-on-click') }
  set openOnClick(value: boolean) { reflectBool(this, 'open-on-click', value) }
  get resetSearchTermOnBlur() { return boolAttr(this, 'reset-search-term-on-blur', true) }
  set resetSearchTermOnBlur(value: boolean) { reflectBool(this, 'reset-search-term-on-blur', value, true) }
  get resetSearchTermOnSelect() { return boolAttr(this, 'reset-search-term-on-select', true) }
  set resetSearchTermOnSelect(value: boolean) { reflectBool(this, 'reset-search-term-on-select', value, true) }
  get resetModelValueOnClear() { return boolAttr(this, 'reset-model-value-on-clear') }
  set resetModelValueOnClear(value: boolean) { reflectBool(this, 'reset-model-value-on-clear', value) }
  get query() { return this.sdk?.query ?? '' }
  set query(value: string) { if (this.sdk) this.sdk.query = value }

  protected normalizeValue(value: unknown) {
    if (!this.multiple) return value ?? null
    return Array.isArray(value) ? value : value == null ? [] : [value]
  }

  protected override render(slots: Slots) {
    this.sdk.itemToValue = comboboxKey
    this.sdk.isItemEqualToValue = Object.is
    this.sdk.setAttribute('auto-highlight', '')
    super.render(slots)
  }

  protected override configure() {
    super.configure()
    reflectStr(this.sdk, 'filter', this.ignoreFilter ? 'false' : undefined)
  }

  protected override listen(signal: AbortSignal) {
    super.listen(signal)
    bindComboboxBehavior(this, this.sdk, {
      openOnFocus: this.openOnFocus, openOnClick: this.openOnClick,
      preserveQueryOnBlur: !this.resetSearchTermOnBlur, preserveQueryOnSelect: !this.resetSearchTermOnSelect,
      resetValueOnClear: this.resetModelValueOnClear,
    }, signal)
    this.sdk.addEventListener('querychange', event => {
      if (event.target !== this.sdk) return
      queueMicrotask(() => {
        if (!event.defaultPrevented && this.isConnected) dispatch(this, 'querychange', { query: event.detail.value })
      })
    }, { signal })
  }
}

export class LoomComboboxAnchorElement extends LoomSdkPart<'div'> {
  static override observedAttributes = ['variant', 'error', 'disabled']
  protected readonly tag = 'div'
  #outline!: HTMLElement
  #line!: HTMLElement

  get variant() { return enumAttr(this, 'variant', variants, 'outlined') }
  set variant(value: FieldVariant) { reflectStr(this, 'variant', value) }
  get error() { return boolAttr(this, 'error') }
  set error(value: boolean) { reflectBool(this, 'error', value) }
  get disabled() { return boolAttr(this, 'disabled') }
  set disabled(value: boolean) { reflectBool(this, 'disabled', value) }

  protected override render(slots: Slots) {
    super.render(slots)
    const doc = this.ownerDocument
    this.#outline = slotPart(doc, 'fieldset', 'combobox-outline', [], { 'aria-hidden': true })
    this.#line = slotPart(doc, 'span', 'combobox-indicator', [], { 'aria-hidden': true })
    this.sdk.prepend(this.#outline)
  }

  protected override configure() {
    this.sdk.dataset.variant = this.variant
    this.sdk.toggleAttribute('data-invalid', this.error)
    this.sdk.toggleAttribute('data-disabled', this.disabled)
    const chrome = this.variant === 'filled' ? this.#line : this.#outline
    if (!chrome.parentNode) this.sdk.firstChild?.replaceWith(chrome)
  }
}

export class LoomComboboxInputElement extends LoomSdkPart<'ui-combobox-input'> {
  static override observedAttributes = ['value', 'placeholder', 'auto-focus', 'aria-label', 'disabled']
  protected readonly tag = 'ui-combobox-input'
  #input!: HTMLInputElement
  #value: string | undefined

  get value() { return this.#input?.value ?? strAttr(this, 'value', '') }
  set value(value: string) {
    reflectStr(this, 'value', value)
    this.updateQuery(value)
  }
  get placeholder() { return strAttr(this, 'placeholder') }
  set placeholder(value: string | undefined) { reflectStr(this, 'placeholder', value) }
  get autoFocus() { return boolAttr(this, 'auto-focus') }
  set autoFocus(value: boolean) { reflectBool(this, 'auto-focus', value) }
  get disabled() { return boolAttr(this, 'disabled') }
  set disabled(value: boolean) { reflectBool(this, 'disabled', value) }

  override focus(options?: FocusOptions) { this.#input?.focus(options) }

  protected override render(_slots: Slots) {
    this.sdk.dataset.loomComboboxPart = ''
    this.#input = slotPart(this.ownerDocument, 'input', 'combobox-input', [], { 'data-loom-slot': 'combobox-input' })
    this.sdk.append(this.#input)
  }

  protected override configure() {
    setAttributes(this.#input, { 'aria-label': this.ariaLabel, placeholder: this.placeholder })
    this.sdk.toggleAttribute('disabled', this.disabled)
    this.#input.disabled = this.disabled || (this.closest('ui-combobox')?.disabled ?? false)
    this.#input.autofocus = this.autoFocus
  }

  protected override listen(_signal: AbortSignal) {
    const value = strAttr(this, 'value')
    if (this.#value !== value) {
      this.#value = value
      this.updateQuery(value ?? '')
    }
  }

  private updateQuery(value: string) {
    if (!this.#input || this.#input.value === value) return
    const root = this.closest('ui-combobox')
    if (root) root.query = value
    else this.#input.value = value
  }
}

export class LoomComboboxTriggerElement extends LoomOverlayAction<'ui-combobox-trigger'> {
  protected readonly tag = 'ui-combobox-trigger'

  protected override buttonContent(slots: Slots) {
    const doc = this.ownerDocument
    return [slotPart(doc, 'span', 'combobox-trigger-icon', slots.default.some(node => node instanceof Element || node.textContent?.trim())
      ? slots.default : [createIcon(chevronDown, { 'data-slot': 'combobox-chevron', width: 24, height: 24 }, doc)],
    { 'aria-hidden': true })]
  }

  protected override prepareControl(control: HTMLElement) {
    super.prepareControl(control)
    this.sdk.dataset.loomComboboxPart = ''
    if (!control.hasAttribute('aria-label')) control.setAttribute('aria-label', 'Show options')
  }
}

export class LoomComboboxCancelElement extends LoomOverlayAction<'ui-combobox-clear'> {
  protected readonly tag = 'ui-combobox-clear'

  protected override buttonContent(slots: Slots) {
    return slots.default.some(node => node instanceof Element || node.textContent?.trim())
      ? slots.default : [createIcon(close, { 'data-slot': 'combobox-close', width: 20, height: 20 }, this.ownerDocument)]
  }

  protected override prepareControl(control: HTMLElement) {
    super.prepareControl(control)
    this.sdk.dataset.loomComboboxPart = ''
    if (!control.hasAttribute('aria-label')) control.setAttribute('aria-label', 'Clear')
    if (control.dataset.slot === 'combobox-cancel') control.dataset.m3Action = 'combobox-cancel'
    ensureRipple(this.ownerDocument)
  }
}

export class LoomComboboxContentElement extends LoomMenuSurface<'ui-combobox-content'> {
  protected readonly tag = 'ui-combobox-content'
  protected readonly offset = SELECT_SIDE_OFFSET
  protected override readonly defaultSide = 'bottom'
  protected override readonly defaultAlign = 'start'
  protected override readonly widthMode = 'exact'
  protected override readonly triggerSelector = '[data-slot="combobox-anchor"], input[data-slot="combobox-input"]'
}

export class LoomComboboxItemElement extends LoomChoiceItem<'ui-combobox-item'> {
  protected readonly tag = 'ui-combobox-item'
  #model?: { value: unknown }

  get value(): unknown { return this.#model ? this.#model.value : strAttr(this, 'value') }
  set value(value: unknown) {
    this.#model = value !== undefined && typeof value !== 'string' ? { value } : undefined
    reflectStr(this, 'value', typeof value === 'string' ? value : null)
    if (this.sdk) this.sdk.value = this.value
  }

  override attributeChangedCallback(name: string, previous: string | null, value: string | null) {
    if (name === 'value' && previous !== value && value !== null) this.#model = undefined
    super.attributeChangedCallback(name, previous, value)
  }

  protected override configure() {
    super.configure()
    reflectStr(this.sdk, 'value', this.getAttribute('value'))
    this.sdk.value = this.#model?.value
  }

  protected override render(slots: Slots) {
    const doc = this.ownerDocument
    this.sdk.append(
      slotPart(doc, 'span', 'combobox-item-text', slots.default),
      sdkPart(doc, 'ui-combobox-item-indicator', 'combobox-item-indicator',
        slots.named.get('indicator') ?? [createIcon(check, { 'data-slot': 'combobox-item-check', width: 20, height: 20 }, doc)]),
    )
    ensureRipple(doc)
  }
}

export class LoomComboboxItemIndicatorElement extends LoomSdkPart<'ui-combobox-item-indicator'> {
  static override observedAttributes = ['force-mount']
  protected readonly tag = 'ui-combobox-item-indicator'

  protected override configure() {
    setAttributes(this.sdk, { 'aria-hidden': true, 'keep-mounted': boolAttr(this, 'force-mount') })
  }
}

export class LoomComboboxEmptyElement extends LoomSdkPart<'ui-combobox-empty'> {
  protected readonly tag = 'ui-combobox-empty'

  protected override render(slots: Slots) {
    this.sdk.hidden = true
    super.render(slots)
  }
}

export class LoomComboboxGroupElement extends LoomSdkPart<'ui-combobox-group'> { protected readonly tag = 'ui-combobox-group' }
export class LoomComboboxLabelElement extends LoomSdkPart<'ui-combobox-group-label'> { protected readonly tag = 'ui-combobox-group-label' }
export class LoomComboboxSeparatorElement extends LoomSdkPart<'ui-combobox-separator'> { protected readonly tag = 'ui-combobox-separator' }

export function defineComboboxAnchor() { defineElement('loom-combobox-anchor', LoomComboboxAnchorElement) }

export function defineComboboxInput() { defineElement('loom-combobox-input', LoomComboboxInputElement) }

export function defineComboboxTrigger() { defineElement('loom-combobox-trigger', LoomComboboxTriggerElement) }

export function defineComboboxCancel() { defineElement('loom-combobox-cancel', LoomComboboxCancelElement) }

export function defineComboboxContent() { defineElement('loom-combobox-content', LoomComboboxContentElement) }

export function defineComboboxEmpty() { defineElement('loom-combobox-empty', LoomComboboxEmptyElement) }

export function defineComboboxGroup() { defineElement('loom-combobox-group', LoomComboboxGroupElement) }

export function defineComboboxLabel() { defineElement('loom-combobox-label', LoomComboboxLabelElement) }

export function defineComboboxItem() { defineElement('loom-combobox-item', LoomComboboxItemElement) }

export function defineComboboxItemIndicator() { defineElement('loom-combobox-item-indicator', LoomComboboxItemIndicatorElement) }

export function defineComboboxSeparator() { defineElement('loom-combobox-separator', LoomComboboxSeparatorElement) }

export function defineCombobox() {
  defineElement('loom-combobox', LoomComboboxElement)
  defineComboboxAnchor()
  defineComboboxInput()
  defineComboboxTrigger()
  defineComboboxCancel()
  defineComboboxContent()
  defineComboboxEmpty()
  defineComboboxGroup()
  defineComboboxLabel()
  defineComboboxItem()
  defineComboboxItemIndicator()
  defineComboboxSeparator()
}

declare global {
  interface HTMLElementTagNameMap {
    'loom-combobox': LoomComboboxElement
    'loom-combobox-anchor': LoomComboboxAnchorElement
    'loom-combobox-cancel': LoomComboboxCancelElement
    'loom-combobox-content': LoomComboboxContentElement
    'loom-combobox-empty': LoomComboboxEmptyElement
    'loom-combobox-group': LoomComboboxGroupElement
    'loom-combobox-input': LoomComboboxInputElement
    'loom-combobox-item': LoomComboboxItemElement
    'loom-combobox-item-indicator': LoomComboboxItemIndicatorElement
    'loom-combobox-label': LoomComboboxLabelElement
    'loom-combobox-separator': LoomComboboxSeparatorElement
    'loom-combobox-trigger': LoomComboboxTriggerElement
  }
}
