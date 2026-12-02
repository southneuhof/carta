import { defineElement, optionalPart, reflectStr, setAttributes, slotPart, strAttr } from '../internal/dom.js'
import type { Slots } from '../internal/dom.js'
import { LoomField } from '../internal/field.js'

export class LoomTextFieldElement extends LoomField<HTMLInputElement> {
  static override observedAttributes = [...LoomField.observedAttributes, 'prefix', 'suffix', 'type', 'autocomplete']
  protected readonly fieldSlot = 'text-field'
  protected readonly input = this.ownerDocument.createElement('input')
  #prefix = slotPart(this.ownerDocument, 'span', 'text-field-prefix', [])
  #suffix = slotPart(this.ownerDocument, 'span', 'text-field-suffix', [])

  override get prefix() { return this.getAttribute('prefix') }
  override set prefix(value: string | null) { reflectStr(this, 'prefix', value) }
  get suffix() { return strAttr(this, 'suffix') }
  set suffix(value: string | undefined) { reflectStr(this, 'suffix', value) }
  get type() { return strAttr(this, 'type', 'text') }
  set type(value: string) { reflectStr(this, 'type', value) }
  get autocomplete() { return strAttr(this, 'autocomplete') }
  set autocomplete(value: string | undefined) { reflectStr(this, 'autocomplete', value) }

  protected override get fieldPrefix() { return this.prefix ?? undefined }

  protected override fieldContent(slots: Slots) {
    const doc = this.ownerDocument
    return [
      ...optionalPart(doc, 'span', 'text-field-leading', slots.named.get('leading')),
      slotPart(doc, 'div', 'text-field-content', [this.input]),
    ]
  }

  protected override sync(signal: AbortSignal) {
    setAttributes(this.input, { type: this.type, autocomplete: this.autocomplete })
    super.sync(signal)
  }

  protected override update() {
    super.update()
    if (this.prefix) {
      this.#prefix.textContent = this.prefix
      if (!this.#prefix.parentNode) this.input.before(this.#prefix)
    } else this.#prefix.remove()

    if (this.suffix) {
      this.#suffix.textContent = this.suffix
      this.#suffix.hidden = Boolean(this.label && !this.hasAttribute('data-floated'))
      if (!this.#suffix.parentNode) this.input.after(this.#suffix)
    } else this.#suffix.remove()
  }
}

export function defineTextField() { defineElement('loom-text-field', LoomTextFieldElement) }

declare global {
  interface HTMLElementTagNameMap {
    'loom-text-field': LoomTextFieldElement
  }
}
