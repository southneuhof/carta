import '@ui-sdk/web/radio'
import type { Orientation } from '@southneuhof/loom-m3-core'
import { boolAttr, defineElement, dispatch, enumAttr, LoomElement, reflectBool, reflectStr, setAttributes, slotPart, strAttr } from '../internal/dom.js'
import type { Slots } from '../internal/dom.js'
import { LoomLabeledControl } from '../internal/labeled-control.js'

const orientations: readonly Orientation[] = ['horizontal', 'vertical']

export class LoomRadioGroupElement extends LoomElement {
  static override observedAttributes = ['value', 'default-value', 'name', 'orientation', 'disabled', 'required', 'aria-label', 'aria-labelledby', 'form']

  #group = this.ownerDocument.createElement('ui-radio-group')
  #initialized = false
  #valueAttribute: string | null = null

  get value() { return this.#initialized ? this.#group.value ?? '' : strAttr(this, 'value') ?? this.defaultValue ?? '' }
  set value(value: string) {
    if (this.#initialized) this.#group.value = value || null
    else reflectStr(this, 'value', value)
  }
  get defaultValue() { return strAttr(this, 'default-value') }
  set defaultValue(value: string | undefined) { reflectStr(this, 'default-value', value) }
  get name() { return strAttr(this, 'name') }
  set name(value: string | undefined) { reflectStr(this, 'name', value) }
  get orientation() { return enumAttr(this, 'orientation', orientations, 'vertical') }
  set orientation(value: Orientation) { reflectStr(this, 'orientation', value) }
  get disabled() { return boolAttr(this, 'disabled') }
  set disabled(value: boolean) { reflectBool(this, 'disabled', value) }
  get required() { return boolAttr(this, 'required') }
  set required(value: boolean) { reflectBool(this, 'required', value) }

  protected setup(slots: Slots) {
    this.#group.dataset.slot = 'radio-group'
    this.#syncOptions()
    this.#group.append(...slots.default)
    this.replaceChildren(this.#group)
    this.#initialized = true
  }

  protected sync(signal: AbortSignal) {
    this.#syncOptions()
    const value = this.getAttribute('value')
    if (value !== this.#valueAttribute) {
      this.#valueAttribute = value
      this.#group.value = value
    }
    this.#group.addEventListener('valuechange', event => {
      const value = event.detail.value
      queueMicrotask(() => {
        if (this.isConnected && !event.defaultPrevented && this.#group.value === value) {
          dispatch(this, 'valuechange', { value: value ?? '' })
        }
      })
    }, { signal })
  }

  #syncOptions() {
    setAttributes(this.#group, {
      'default-value': this.defaultValue,
      orientation: this.orientation,
      'data-orientation': this.orientation,
      disabled: this.disabled,
      required: this.required ? '' : undefined,
      name: this.name,
      form: strAttr(this, 'form'),
      'aria-label': this.ariaLabel,
      'aria-labelledby': strAttr(this, 'aria-labelledby'),
    })
  }
}

export class LoomRadioGroupItemElement extends LoomLabeledControl {
  static override observedAttributes = [...LoomLabeledControl.observedAttributes, 'value', 'error', 'aria-invalid']
  protected readonly control = this.ownerDocument.createElement('ui-radio')

  get value() { return strAttr(this, 'value', '') }
  set value(value: string) { reflectStr(this, 'value', value) }
  get error() { return boolAttr(this, 'error') }
  set error(value: boolean) { reflectBool(this, 'error', value) }

  protected setup(slots: Slots) {
    const doc = this.ownerDocument
    this.control.append(slotPart(doc, 'span', 'radio-group-ring', [
      slotPart(doc, 'span', 'radio-group-indicator', []),
    ], { 'aria-hidden': true }))
    reflectStr(this.control, 'value', this.value)
    this.setupLabel(slots, 'radio-group', 'radio-group-item')
  }

  protected sync(signal: AbortSignal) {
    this.syncLabel()
    setAttributes(this.control, { value: this.value, 'data-invalid': this.error ? '' : undefined, 'aria-invalid': this.error ? true : this.ariaInvalid })
    this.control.addEventListener('keydown', event => {
      const group = this.control.closest('ui-radio-group')
      const horizontal = group?.getAttribute('orientation') === 'horizontal'
      const perpendicular = horizontal ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight']
      if (event.key === 'Enter' || perpendicular.includes(event.key)) {
        event.preventDefault()
        return
      }
      if (!group || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      const first = event.key === 'Home' || event.key === 'PageUp'
      if (!first && event.key !== 'End' && event.key !== 'PageDown') return
      event.preventDefault()
      const radios = [...group.querySelectorAll<HTMLElementTagNameMap['ui-radio']>('ui-radio:not(:disabled):not([aria-disabled="true"])')]
        .filter(radio => radio.closest('ui-radio-group') === group)
      const target = first ? radios[0] : radios.at(-1)
      target?.focus()
    }, { capture: true, signal })
  }
}

export function defineRadioGroupItem() { defineElement('loom-radio-group-item', LoomRadioGroupItemElement) }
export function defineRadioGroup() {
  defineRadioGroupItem()
  defineElement('loom-radio-group', LoomRadioGroupElement)
}

declare global {
  interface HTMLElementTagNameMap {
    'loom-radio-group': LoomRadioGroupElement
    'loom-radio-group-item': LoomRadioGroupItemElement
  }
}
