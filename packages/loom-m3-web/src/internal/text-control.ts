import { boolAttr, dispatch, LoomElement, nextId, reflectBool, reflectStr, setAttributes, strAttr } from './dom.js'

export abstract class LoomTextControl<T extends HTMLInputElement | HTMLTextAreaElement> extends LoomElement {
  static override observedAttributes = ['value', 'placeholder', 'disabled', 'name', 'input-id', 'aria-label', 'aria-labelledby', 'form']
  protected abstract readonly input: T
  #generatedId?: string
  #defaultValue?: string
  #pendingValue?: string

  get value() { return this.#defaultValue === undefined ? this.#pendingValue ?? strAttr(this, 'value', '') : this.input.value }
  set value(value: string) {
    if (this.#defaultValue === undefined) {
      this.#pendingValue = value
    } else {
      this.input.value = value
      if (this.isConnected) this.update()
    }
  }

  get placeholder() { return strAttr(this, 'placeholder') }
  set placeholder(value: string | undefined) { reflectStr(this, 'placeholder', value) }
  get disabled() { return boolAttr(this, 'disabled') }
  set disabled(value: boolean) { reflectBool(this, 'disabled', value) }
  get name() { return strAttr(this, 'name') }
  set name(value: string | undefined) { reflectStr(this, 'name', value) }
  get inputId() { return strAttr(this, 'input-id') }
  set inputId(value: string | undefined) { reflectStr(this, 'input-id', value) }

  override focus(options?: FocusOptions) { this.input.focus(options) }
  override blur() { this.input.blur() }

  protected get inputLabel() { return this.ariaLabel }
  protected get inputPlaceholder() { return this.placeholder }

  protected override sync(signal: AbortSignal) {
    this.#generatedId ??= nextId(this.localName)
    setAttributes(this.input, {
      id: this.inputId || this.#generatedId,
      name: this.name,
      disabled: this.disabled,
      placeholder: this.inputPlaceholder,
      'aria-label': this.inputLabel,
      'aria-labelledby': strAttr(this, 'aria-labelledby'),
      form: strAttr(this, 'form'),
    })
    const value = strAttr(this, 'value', '')
    if (value !== this.#defaultValue) {
      this.input.defaultValue = this.#defaultValue = value
      this.input.value = this.#pendingValue ?? value
      this.#pendingValue = undefined
    }

    const update = () => this.update()
    this.input.addEventListener('input', () => {
      update()
      dispatch(this, 'valuechange', { value: this.value })
    }, { signal })
    this.input.addEventListener('change', update, { signal })
    this.input.addEventListener('focus', update, { signal })
    this.input.addEventListener('blur', update, { signal })
    const view = this.ownerDocument.defaultView
    let resetTimer: number | undefined
    this.ownerDocument.addEventListener('reset', event => {
      if (event.target !== this.input.form) return
      view?.clearTimeout(resetTimer)
      resetTimer = view?.setTimeout(() => {
        if (!event.defaultPrevented) update()
      })
    }, { capture: true, signal })
    signal.addEventListener('abort', () => view?.clearTimeout(resetTimer), { once: true })
    update()
  }

  protected abstract update(): void
}
