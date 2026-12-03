import { boolAttr, reflectBool, reflectStr, setAttributes, strAttr } from './dom.js'
import { listenValue, LoomOpenRoot, LoomSdkPart, readList, writeList } from './sdk-part.js'

function modelAttribute(value: unknown) {
  if (typeof value === 'string') return value
  if (Array.isArray(value) && value.every(entry => typeof entry === 'string')) return writeList(value) ?? null
  return null
}

export abstract class LoomChoiceRoot<K extends 'ui-select' | 'ui-combobox', Model> extends LoomOpenRoot<K> {
  static override observedAttributes = [...LoomOpenRoot.observedAttributes, 'value', 'default-value', 'multiple', 'disabled', 'name', 'required', 'form']
  #initial?: { value: Model }
  #default?: { value: Model }
  #initialized = false

  get multiple() { return boolAttr(this, 'multiple') }
  set multiple(value: boolean) { reflectBool(this, 'multiple', value) }
  get disabled() { return boolAttr(this, 'disabled') }
  set disabled(value: boolean) { reflectBool(this, 'disabled', value) }
  get required() { return boolAttr(this, 'required') }
  set required(value: boolean) { reflectBool(this, 'required', value) }
  get name() { return strAttr(this, 'name') }
  set name(value: string | undefined) { reflectStr(this, 'name', value) }

  get defaultValue(): Model {
    return this.#default ? this.#default.value : this.normalizeValue(this.readValue(this.getAttribute('default-value')))
  }

  set defaultValue(value: Model) {
    const attribute = modelAttribute(value)
    this.#default = attribute === null ? { value } : undefined
    reflectStr(this, 'default-value', attribute)
  }

  get value(): Model { return this.sdk ? this.normalizeValue(this.sdk.value) : this.initialValue() }

  set value(value: Model) {
    this.reflectState('value', modelAttribute(value))
    if (this.sdk) this.sdk.value = this.normalizeValue(value) ?? null
    else this.#initial = { value }
  }

  protected abstract normalizeValue(value: unknown): Model

  private readValue(value: string | null) {
    return this.multiple ? readList(value) : value ?? undefined
  }

  private initialValue(): Model {
    const attribute = this.getAttribute('value')
    return this.#initial ? this.normalizeValue(this.#initial.value) :
      attribute === null ? this.defaultValue : this.normalizeValue(this.readValue(attribute))
  }

  override attributeChangedCallback(name: string, previous: string | null, value: string | null) {
    if (previous !== value) {
      if (name === 'value') this.#initial = undefined
      if (name === 'default-value' && value !== null) this.#default = undefined
    }
    super.attributeChangedCallback(name, previous, value)
  }

  protected override configure() {
    super.configure()
    const initial = this.defaultValue
    const defaultValue = Array.isArray(initial) && initial.every(value => typeof value === 'string') ? initial.join(',') :
      typeof initial === 'string' ? initial : undefined
    setAttributes(this.sdk, {
      'default-value': defaultValue, multiple: this.multiple, disabled: this.disabled,
      required: this.required, name: this.name, form: strAttr(this, 'form'),
    })
    if (!this.#initialized) {
      const value = this.initialValue()
      if (value != null) this.sdk.value = value
      this.#initialized = true
    }
  }

  protected override listen(signal: AbortSignal) {
    super.listen(signal)
    listenValue(this, this.sdk, signal, value => {
      const normalized = this.normalizeValue(value)
      this.reflectState('value', modelAttribute(normalized))
      return normalized
    })
    this.applyState('value', value => { this.sdk.value = this.readValue(value) ?? null })
  }
}

export abstract class LoomChoiceItem<K extends 'ui-select-item' | 'ui-combobox-item'> extends LoomSdkPart<K> {
  static override observedAttributes = ['value', 'disabled', 'text-value']

  get disabled() { return boolAttr(this, 'disabled') }
  set disabled(value: boolean) { reflectBool(this, 'disabled', value) }
  get textValue() { return strAttr(this, 'text-value') }
  set textValue(value: string | undefined) { reflectStr(this, 'text-value', value) }

  protected override configure() {
    setAttributes(this.sdk, { disabled: this.disabled, label: this.textValue })
  }
}
