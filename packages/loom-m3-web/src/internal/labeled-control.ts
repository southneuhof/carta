import { boolAttr, ensureRipple, LoomElement, nextId, reflectBool, reflectStr, setAttributes, slotPart, strAttr } from './dom.js'
import type { Slots } from './dom.js'

export abstract class LoomLabeledControl extends LoomElement {
  static override observedAttributes = ['label', 'input-id', 'disabled', 'aria-label', 'aria-labelledby']
  protected abstract readonly control: HTMLElement
  #labelElement?: HTMLLabelElement
  #labelSlot?: Node[]
  #slot?: string
  #generatedId?: string

  get label() { return strAttr(this, 'label') }
  set label(value: string | undefined) { reflectStr(this, 'label', value) }
  get inputId() { return strAttr(this, 'input-id') }
  set inputId(value: string | undefined) { reflectStr(this, 'input-id', value) }
  get disabled() { return boolAttr(this, 'disabled') }
  set disabled(value: boolean) { reflectBool(this, 'disabled', value) }

  override focus(options?: FocusOptions) { this.control.focus(options) }
  override click() { this.control.click() }

  protected setupLabel(slots: Slots, fieldSlot: string, controlSlot = fieldSlot) {
    const doc = this.ownerDocument
    this.#slot = fieldSlot
    this.#generatedId = nextId(`loom-${controlSlot}`)
    this.#labelSlot = slots.default.filter(node => node instanceof Element || Boolean(node.textContent?.trim())).length ? slots.default : undefined
    this.#labelElement = slotPart(doc, 'label', `${fieldSlot}-label`, this.#labelSlot ?? [], { id: `${this.#generatedId}-label` })
    this.control.dataset.slot = controlSlot
    this.syncLabel()
    ensureRipple(doc)
    this.replaceChildren(this.control, ...(this.hasAttribute('data-slot') ? [this.#labelElement] : []))
  }

  protected syncLabel() {
    const label = this.#labelElement
    if (!label) return
    const id = this.inputId || this.#generatedId
    const hasLabel = Boolean(this.#labelSlot || this.label)
    reflectStr(this, 'data-slot', hasLabel ? `${this.#slot}-field` : undefined)
    setAttributes(this.control, {
      id,
      'aria-label': this.ariaLabel,
      'aria-labelledby': strAttr(this, 'aria-labelledby') ?? (hasLabel && !this.ariaLabel ? label.id : undefined),
      disabled: this.disabled,
    })
    if (hasLabel) {
      label.htmlFor = id ?? ''
      if (!this.#labelSlot && label.textContent !== this.label) label.textContent = this.label ?? ''
      if (this.control.parentNode === this && label.parentNode !== this) this.append(label)
    } else label.remove()
  }
}

export abstract class LoomFormToggle extends LoomLabeledControl {
  static override observedAttributes = [...LoomLabeledControl.observedAttributes, 'required', 'name', 'value', 'form']

  get required() { return boolAttr(this, 'required') }
  set required(value: boolean) { reflectBool(this, 'required', value) }
  get name() { return strAttr(this, 'name') }
  set name(value: string | undefined) { reflectStr(this, 'name', value) }
  get value() { return strAttr(this, 'value') }
  set value(value: string | undefined) { reflectStr(this, 'value', value) }

  protected syncForm() {
    setAttributes(this.control, {
      required: this.required ? '' : undefined,
      name: this.name,
      value: this.value,
      form: strAttr(this, 'form'),
    })
  }
}
