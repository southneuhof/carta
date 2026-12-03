import { resolveActionAttributes } from '@southneuhof/loom-m3-core/contracts'
import type { ActionShape, ActionSize, ActionTone } from '@southneuhof/loom-m3-core'
import { boolAttr, dispatch, ensureRipple, enumAttr, LoomElement, reflectBool, reflectStr, setAttributes, strAttr } from './dom.js'
import type { Slots } from './dom.js'

type ActionTag = 'button' | 'a' | 'span' | 'div'
type ActionOptions = Parameters<typeof resolveActionAttributes<ActionTag, 'button'>>[0] & {
  name?: string
  value?: string
  form?: string
}
type ButtonType = NonNullable<ActionOptions['type']>

export const actionSizes: readonly ActionSize[] = ['xs', 'sm', 'md', 'lg', 'xl']
export const actionShapes: readonly ActionShape[] = ['round', 'square']
export const actionTones: readonly ActionTone[] = ['default', 'error']
const buttonTypes: readonly ButtonType[] = ['button', 'submit', 'reset']

export function buttonType(el: Element) {
  return enumAttr(el, 'type', buttonTypes, 'button')
}

export class NativeAction {
  #control?: HTMLElement

  constructor(
    private parent: HTMLElement,
    private content: Node[],
    private slot: string,
    private action?: string,
  ) {}

  get control() {
    return this.#control
  }

  sync({ name, value, form, ...options }: ActionOptions, attributes: Parameters<typeof setAttributes>[1] = {}) {
    const { tag, attributes: action } = resolveActionAttributes(options)
    let control = this.#control
    if (!control || control.localName !== tag) {
      const replacement = this.parent.ownerDocument.createElement(tag)
      replacement.append(...this.content)
      if (control) control.replaceWith(replacement)
      else this.parent.prepend(replacement)
      this.#control = control = replacement
    }
    setAttributes(control, {
      'data-slot': this.slot,
      'data-m3-action': this.action,
      'data-loom-control': '',
      ...action,
      ...(tag === 'button' ? { name, value, form } : {}),
      ...attributes,
    })
    return control
  }
}

export function handleAction(control: HTMLElement, disabled: boolean, signal: AbortSignal, activate?: (event: MouseEvent) => void) {
  control.addEventListener('click', event => {
    if (disabled) {
      event.preventDefault()
      event.stopImmediatePropagation()
    } else if (!event.defaultPrevented) {
      activate?.(event)
    }
  }, { signal })

  if (control.localName === 'span' && control.getAttribute('role') === 'button') {
    control.addEventListener('keydown', event => {
      if (disabled || event.defaultPrevented || event.target !== control) return
      if (event.key !== 'Enter' && event.key !== ' ') return
      event.preventDefault()
      if (!event.repeat) control.click()
    }, { signal })
  }
}

export abstract class LoomActionElement extends LoomElement {
  static override observedAttributes = ['disabled', 'href', 'type', 'aria-label', 'name', 'value', 'form']
  protected action?: NativeAction

  get disabled() { return boolAttr(this, 'disabled') }
  set disabled(value: boolean) { reflectBool(this, 'disabled', value) }
  get href() { return strAttr(this, 'href') }
  set href(value: string | undefined) { reflectStr(this, 'href', value) }
  get type() { return buttonType(this) }
  set type(value: ButtonType) { reflectStr(this, 'type', value) }
  get name() { return strAttr(this, 'name') }
  set name(value: string | undefined) { reflectStr(this, 'name', value) }
  get value() { return strAttr(this, 'value') }
  set value(value: string | undefined) { reflectStr(this, 'value', value) }
  get form() { return strAttr(this, 'form') }
  set form(value: string | undefined) { reflectStr(this, 'form', value) }

  override focus(options?: FocusOptions) {
    this.action?.control?.focus(options)
  }

  override click() {
    this.action?.control?.click()
  }

  protected setupAction(slot: string, content: Node[], action = slot) {
    this.action = new NativeAction(this, content, slot, action)
    ensureRipple(this.ownerDocument)
  }

  protected get actionOptions(): ActionOptions {
    return { disabled: this.disabled, href: this.href, type: this.type, name: this.name, value: this.value, form: this.form }
  }
}

const buttonTags: readonly ('button' | 'a' | 'span')[] = ['button', 'a', 'span']

export abstract class LoomToggleAction extends LoomActionElement {
  static override observedAttributes = [
    ...LoomActionElement.observedAttributes, 'variant', 'size', 'shape', 'tone',
    'toggle', 'selected', 'as', 'target', 'rel',
  ]
  protected abstract get actionSlot(): string
  protected abstract get appearance(): Parameters<typeof setAttributes>[1]
  protected abstract content(slots: Slots): Node[]

  get size() { return enumAttr(this, 'size', actionSizes, 'sm') }
  set size(value: ActionSize) { reflectStr(this, 'size', value) }
  get shape() { return enumAttr(this, 'shape', actionShapes, 'round') }
  set shape(value: ActionShape) { reflectStr(this, 'shape', value) }
  get tone() { return enumAttr(this, 'tone', actionTones, 'default') }
  set tone(value: ActionTone) { reflectStr(this, 'tone', value) }
  get toggle() { return boolAttr(this, 'toggle') }
  set toggle(value: boolean) { reflectBool(this, 'toggle', value) }
  get selected() { return boolAttr(this, 'selected') }
  set selected(value: boolean) { reflectBool(this, 'selected', value) }
  get as() { return buttonTags.find(tag => tag === this.getAttribute('as')) }
  set as(value: typeof buttonTags[number] | undefined) { reflectStr(this, 'as', value) }
  get target() { return strAttr(this, 'target') }
  set target(value: string | undefined) { reflectStr(this, 'target', value) }
  get rel() { return strAttr(this, 'rel') }
  set rel(value: string | undefined) { reflectStr(this, 'rel', value) }

  protected setup(slots: Slots) {
    this.setupAction(this.actionSlot, this.content(slots))
  }

  protected sync(signal: AbortSignal) {
    const tag = this.as ?? (this.href === undefined ? 'button' : 'a')
    const spanToggle = tag === 'span' && this.toggle
    const selected = this.toggle || this.hasAttribute('selected') ? this.selected : undefined
    const control = this.action?.sync({
      ...this.actionOptions, as: tag, tone: this.tone, toggle: this.toggle, selected,
      ariaPressed: this.toggle ? this.selected : undefined,
      role: spanToggle ? 'button' : undefined,
    }, {
      'aria-label': this.ariaLabel,
      'data-size': this.size,
      'data-shape': this.shape,
      tabindex: spanToggle && !this.disabled ? 0 : undefined,
      target: tag === 'a' ? this.target : undefined,
      rel: tag === 'a' ? this.rel : undefined,
      ...this.appearance,
    })
    if (!control) return

    handleAction(control, this.disabled, signal, () => {
      if (!this.toggle) return
      this.selected = !this.selected
      dispatch(this, 'selectedchange', { selected: this.selected })
    })
  }
}
