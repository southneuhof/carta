import { formatFieldCounter, resolveFieldState } from '@southneuhof/loom-m3-core/contracts'
import type { FieldVariant } from '@southneuhof/loom-m3-core'
import { boolAttr, enumAttr, nextId, numAttr, optionalPart, reflectBool, reflectStr, setAttributes, slotPart, strAttr } from './dom.js'
import type { Slots } from './dom.js'
import { LoomTextControl } from './text-control.js'

const variants: readonly FieldVariant[] = ['filled', 'outlined']

export abstract class LoomField<T extends HTMLInputElement | HTMLTextAreaElement> extends LoomTextControl<T> {
  static override observedAttributes = [
    ...LoomTextControl.observedAttributes, 'variant', 'label', 'supporting-text', 'error-text', 'error',
    'max-length', 'show-counter', 'readonly', 'required', 'input-class', 'aria-invalid', 'aria-describedby',
  ]

  protected abstract readonly fieldSlot: 'text-field' | 'textarea'
  #parts?: ReturnType<typeof fieldParts>

  get variant() { return enumAttr(this, 'variant', variants, 'outlined') }
  set variant(value: FieldVariant) { reflectStr(this, 'variant', value) }
  get label() { return strAttr(this, 'label') }
  set label(value: string | undefined) { reflectStr(this, 'label', value) }
  get supportingText() { return strAttr(this, 'supporting-text') }
  set supportingText(value: string | undefined) { reflectStr(this, 'supporting-text', value) }
  get errorText() { return strAttr(this, 'error-text') }
  set errorText(value: string | undefined) { reflectStr(this, 'error-text', value) }
  get error() { return boolAttr(this, 'error') }
  set error(value: boolean) { reflectBool(this, 'error', value) }
  get maxLength() {
    const value = numAttr(this, 'max-length')
    return value !== undefined && Number.isInteger(value) && value >= 0 && value <= 2147483647 ? value : undefined
  }
  set maxLength(value: number | undefined) { reflectStr(this, 'max-length', value) }
  get showCounter() { return boolAttr(this, 'show-counter') }
  set showCounter(value: boolean) { reflectBool(this, 'show-counter', value) }
  get readonly() { return boolAttr(this, 'readonly') }
  set readonly(value: boolean) { reflectBool(this, 'readonly', value) }
  get required() { return boolAttr(this, 'required') }
  set required(value: boolean) { reflectBool(this, 'required', value) }
  get inputClass() { return strAttr(this, 'input-class') }
  set inputClass(value: string | undefined) { reflectStr(this, 'input-class', value) }

  protected get fieldPrefix(): string | undefined { return undefined }
  protected override get inputPlaceholder() { return this.placeholder || (this.label ? ' ' : undefined) }

  protected setup(slots: Slots) {
    this.dataset.slot = this.fieldSlot
    const parts = this.#parts = fieldParts(this.ownerDocument, this.fieldSlot)
    parts.container.append(...this.fieldContent(slots))
    parts.container.append(...optionalPart(this.ownerDocument, 'span', `${this.fieldSlot}-trailing`, slots.named.get('trailing')))
    this.replaceChildren(parts.container)
  }

  protected fieldContent(_slots: Slots): Node[] { return [this.input] }

  protected override sync(signal: AbortSignal) {
    setAttributes(this.input, {
      'data-slot': `${this.fieldSlot}-input`,
      maxlength: this.maxLength,
      readonly: this.readonly ? '' : undefined,
      required: this.required ? '' : undefined,
      class: this.inputClass,
    })
    super.sync(signal)
  }

  protected update() {
    if (!this.#parts) return
    const { container, outline, notch, line, label, row, supporting, counter } = this.#parts
    const focused = this.input.matches(':focus')
    const state = resolveFieldState({
      supportingText: this.supportingText, errorText: this.errorText, error: this.error,
      supportingId: supporting.id, placeholder: this.placeholder, prefix: this.fieldPrefix,
      value: this.input.value, focused, ariaInvalid: this.ariaInvalid, ariaDescribedBy: strAttr(this, 'aria-describedby'),
    })
    const { variant, maxLength } = this
    const chrome = variant === 'filled' ? line : outline
    if (container.firstChild !== chrome) container.firstChild?.replaceWith(chrome)
    if (notch.textContent !== (this.label ?? '')) notch.textContent = this.label ?? ''
    label.htmlFor = this.input.id
    if (this.label) {
      if (label.parentNode !== container) chrome.after(label)
      if (label.textContent !== this.label) label.textContent = this.label
    } else label.remove()

    this.dataset.variant = variant
    this.toggleAttribute('data-disabled', this.disabled)
    this.toggleAttribute('data-invalid', state.invalid)
    this.toggleAttribute('data-focused', focused)
    this.toggleAttribute('data-floated', state.floated)
    setAttributes(this.input, { 'aria-invalid': state.ariaInvalid, 'aria-describedby': state.describedBy })
    if (state.supporting) {
      if (supporting.parentNode !== row) row.prepend(supporting)
      if (supporting.textContent !== state.supporting) supporting.textContent = state.supporting
    } else supporting.remove()
    if (this.showCounter && maxLength !== undefined) {
      if (counter.parentNode !== row) row.append(counter)
      counter.textContent = formatFieldCounter(this.input.value.length, maxLength, '/')
    } else counter.remove()
    if (row.childElementCount) {
      if (row.parentNode !== this) this.append(row)
    } else row.remove()
  }
}

function fieldParts(doc: Document, slot: string) {
  const notch = slotPart(doc, 'legend', `${slot}-notch`, [])
  const outline = slotPart(doc, 'fieldset', `${slot}-outline`, [notch], { 'aria-hidden': true })
  return {
    notch, outline,
    container: slotPart(doc, 'div', `${slot}-container`, [outline]),
    line: slotPart(doc, 'span', `${slot}-indicator`, [], { 'aria-hidden': true }),
    label: slotPart(doc, 'label', `${slot}-label`, []),
    row: slotPart(doc, 'div', `${slot}-supporting-row`, []),
    supporting: slotPart(doc, 'span', `${slot}-supporting`, [], { id: nextId(`${slot}-supporting`) }),
    counter: slotPart(doc, 'span', `${slot}-counter`, []),
  }
}
