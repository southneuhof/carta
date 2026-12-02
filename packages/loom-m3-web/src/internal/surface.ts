import { handleAction, NativeAction } from './action.js'
import { boolAttr, ensureRipple, LoomElement, reflectBool, reflectStr, strAttr } from './dom.js'

export abstract class LoomSurfaceElement extends LoomElement {
  static override observedAttributes = ['interactive', 'href', 'disabled', 'aria-label']
  #surface?: NativeAction

  get interactive() { return boolAttr(this, 'interactive') }
  set interactive(value: boolean) { reflectBool(this, 'interactive', value) }
  get href() { return strAttr(this, 'href') }
  set href(value: string | undefined) { reflectStr(this, 'href', value) }
  get disabled() { return boolAttr(this, 'disabled') }
  set disabled(value: boolean) { reflectBool(this, 'disabled', value) }

  override focus(options?: FocusOptions) {
    this.#surface?.control?.focus(options)
  }

  override click() {
    this.#surface?.control?.click()
  }

  protected setupSurface(slot: string, content: Node[]) {
    this.#surface = new NativeAction(this, content, slot)
    ensureRipple(this.ownerDocument)
  }

  protected syncSurface(signal: AbortSignal, attributes: Parameters<NativeAction['sync']>[1], selected?: boolean) {
    const { disabled, href, interactive } = this
    const control = this.#surface?.sync({
      defaultTag: interactive ? 'button' : 'div', href, disabled, selected,
    }, {
      'data-interactive': interactive ? '' : undefined,
      'aria-label': this.ariaLabel,
      ...attributes,
    })
    if (control) handleAction(control, disabled, signal)
  }
}
