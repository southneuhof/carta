import { resizeTextarea } from '@southneuhof/loom-m3-core/dom/textarea'
import { boolAttr, defineElement, numAttr, reflectBool, reflectStr, setAttributes } from '../internal/dom.js'
import { LoomField } from '../internal/field.js'

export class LoomTextareaElement extends LoomField<HTMLTextAreaElement> {
  static override observedAttributes = [...LoomField.observedAttributes, 'rows', 'auto-resize']
  protected readonly fieldSlot = 'textarea'
  protected readonly input = this.ownerDocument.createElement('textarea')
  #restoreSize?: () => void

  get rows() {
    const rows = Math.floor(numAttr(this, 'rows') ?? 3)
    return rows > 0 && rows <= 2147483647 ? rows : 3
  }
  set rows(value: number) { reflectStr(this, 'rows', value) }
  get autoResize() { return boolAttr(this, 'auto-resize') }
  set autoResize(value: boolean) { reflectBool(this, 'auto-resize', value) }

  protected override sync(signal: AbortSignal) {
    setAttributes(this.input, { rows: this.rows, 'data-auto-resize': this.autoResize ? '' : undefined })
    super.sync(signal)
    signal.addEventListener('abort', () => {
      this.#restoreSize?.()
      this.#restoreSize = undefined
    }, { once: true })
  }

  protected override update() {
    super.update()
    this.#restoreSize?.()
    this.#restoreSize = this.autoResize ? resizeTextarea(this.input, this.rows) : undefined
  }
}

export function defineTextarea() { defineElement('loom-textarea', LoomTextareaElement) }

declare global {
  interface HTMLElementTagNameMap {
    'loom-textarea': LoomTextareaElement
  }
}
