import '@ui-sdk/web/menu'
import type { UiMenuElement } from '@ui-sdk/web/menu'
import type { ActionSize, ActionTone, Alignment, MenuLayout, SplitButtonVariant } from '@southneuhof/loom-m3-core'
import { resolveActionAttributes, resolveMenuSurface } from '@southneuhof/loom-m3-core/contracts'
import { splitChevron } from '@southneuhof/loom-m3-core/icons'
import { actionSizes, actionTones, buttonType, handleAction, NativeAction } from '../internal/action.js'
import { boolAttr, createIcon, defineElement, dispatch, ensureRipple, enumAttr, LoomElement, numAttr, optionalPart, reflectBool, reflectStr, setAttributes, slotPart, strAttr } from '../internal/dom.js'
import type { Slots } from '../internal/dom.js'
import { defineMenuViewport } from '../menu-viewport.js'
import { defineSdkSlots } from '../sdk-slots.js'

const variants: readonly SplitButtonVariant[] = ['elevated', 'filled', 'tonal', 'outlined']
const layouts: readonly MenuLayout[] = ['standard', 'grouped']
const alignments: readonly Alignment[] = ['start', 'center', 'end']

function slottedControl(nodes?: Element[]) {
  const node = nodes?.length === 1 ? nodes[0] : undefined
  if (node instanceof HTMLButtonElement || node instanceof HTMLAnchorElement) return node
}

function authoredAction(control: HTMLButtonElement | HTMLAnchorElement) {
  return {
    as: control instanceof HTMLButtonElement ? 'button' as const : 'a' as const,
    href: control.getAttribute('href'),
    type: control instanceof HTMLButtonElement && control.hasAttribute('type') ? buttonType(control) : undefined,
    disabled: control.hasAttribute('disabled') || control.getAttribute('aria-disabled') === 'true',
  }
}

export class LoomSplitButtonElement extends LoomElement {
  static override observedAttributes = [
    'open', 'variant', 'size', 'tone', 'disabled', 'href', 'type', 'menu-aria-label',
    'menu-enabled', 'menu-layout', 'menu-vibrant', 'align', 'side-offset',
  ]
  #menu?: UiMenuElement
  #group?: HTMLElement
  #primary?: NativeAction
  #slottedPrimary?: { control: HTMLButtonElement | HTMLAnchorElement; options: ReturnType<typeof authoredAction> }
  #trigger?: HTMLElement
  #trailing?: HTMLButtonElement | HTMLAnchorElement
  #trailingOptions?: ReturnType<typeof authoredAction>
  #content?: HTMLElement

  get open() { return boolAttr(this, 'open') }
  set open(value: boolean) { reflectBool(this, 'open', value) }
  get variant() { return enumAttr(this, 'variant', variants, 'filled') }
  set variant(value: SplitButtonVariant) { reflectStr(this, 'variant', value) }
  get size() { return enumAttr(this, 'size', actionSizes, 'sm') }
  set size(value: ActionSize) { reflectStr(this, 'size', value) }
  get tone() { return enumAttr(this, 'tone', actionTones, 'default') }
  set tone(value: ActionTone) { reflectStr(this, 'tone', value) }
  get disabled() { return boolAttr(this, 'disabled') }
  set disabled(value: boolean) { reflectBool(this, 'disabled', value) }
  get href() { return strAttr(this, 'href') }
  set href(value: string | undefined) { reflectStr(this, 'href', value) }
  get type() { return buttonType(this) }
  set type(value: ReturnType<typeof buttonType>) { reflectStr(this, 'type', value) }
  get menuAriaLabel() { return strAttr(this, 'menu-aria-label', 'More options') }
  set menuAriaLabel(value: string) { reflectStr(this, 'menu-aria-label', value) }
  get menuEnabled() { return boolAttr(this, 'menu-enabled', true) }
  set menuEnabled(value: boolean) { reflectBool(this, 'menu-enabled', value, true) }
  get menuLayout() { return enumAttr(this, 'menu-layout', layouts, 'standard') }
  set menuLayout(value: MenuLayout) { reflectStr(this, 'menu-layout', value) }
  get menuVibrant() { return boolAttr(this, 'menu-vibrant') }
  set menuVibrant(value: boolean) { reflectBool(this, 'menu-vibrant', value) }
  get align() { return enumAttr(this, 'align', alignments, 'end') }
  set align(value: Alignment) { reflectStr(this, 'align', value) }
  get sideOffset() { return numAttr(this, 'side-offset') ?? 4 }
  set sideOffset(value: number) { reflectStr(this, 'side-offset', value) }

  override disconnectedCallback() {
    super.disconnectedCallback()
    if (this.#menu?.open) this.#menu.open = false
  }

  protected setup(slots: Slots) {
    const doc = this.ownerDocument
    const primarySlot = slots.named.get('primary')
    const primary = slottedControl(primarySlot)
    const trailingSlot = slots.named.get('trailing')
    const trailing = slottedControl(trailingSlot)
    const trailingContent = trailingSlot ?? slots.named.get('trailing-icon') ?? [createIcon(splitChevron, {}, doc)]
    const menu = doc.createElement('ui-menu')
    const content = doc.createElement('ui-menu-content')
    const viewport = doc.createElement('loom-menu-viewport')
    viewport.dataset.slot = 'menu-viewport'
    viewport.dataset.menuSurface = ''
    viewport.append(...(slots.named.get('menu') ?? []))
    const reveal = doc.createElement('div')
    reveal.dataset.menuReveal = ''
    reveal.append(viewport)
    setAttributes(content, {
      'data-slot': 'split-button-menu', 'data-loom-slot': 'split-button-menu', 'data-menu-shadow': '',
      class: 'm3-menu-motion', hidden: '',
    })
    content.append(reveal)

    const button = trailing ?? doc.createElement('button')
    if (!trailing) button.append(slotPart(doc, 'span', 'split-button-trailing-icon', trailingContent, { 'aria-hidden': true }))
    const trigger = doc.createElement('ui-menu-trigger')
    trigger.dataset.loomSplitTrigger = ''
    trigger.append(button)

    const group = slotPart(doc, 'div', 'split-button', [trigger, content])
    if (primary) {
      this.#slottedPrimary = { control: primary, options: authoredAction(primary) }
      group.prepend(primary)
    } else {
      const leading = optionalPart(doc, 'span', 'split-button-leading-icon', slots.named.get('leading'), { 'aria-hidden': true })
      this.#primary = new NativeAction(group, [...leading, ...(primarySlot ?? slots.default)], 'split-button-leading', 'split-button-leading')
    }

    this.#menu = menu
    this.#group = group
    this.#trigger = trigger
    this.#trailing = button
    this.#trailingOptions = trailing ? authoredAction(trailing) : undefined
    this.#content = content
    this.#syncChrome()

    const wrapper = doc.createElement('loom-sdk-slots')
    menu.open = this.open && this.menuEnabled && !this.disabled
    menu.append(group)
    wrapper.append(menu)
    const unusedNodes = [...this.childNodes]
    if (unusedNodes.some(node => node instanceof Element || node.textContent?.trim())) {
      const unused = doc.createElement('span')
      unused.hidden = true
      unused.append(...unusedNodes)
      wrapper.append(unused)
    }
    this.prepend(wrapper)
    ensureRipple(doc)
  }

  protected sync(signal: AbortSignal) {
    const primary = this.#syncChrome()
    const menu = this.#menu
    if (!menu || !primary || !this.#trailing) return

    const open = this.open && this.menuEnabled && !this.disabled
    if (menu.open !== open) menu.open = open
    menu.addEventListener('openchange', event => {
      if (event.target !== menu) return
      event.stopPropagation()
      if (this.open === event.detail.value) return
      this.open = event.detail.value
      dispatch(this, 'openchange', { open: this.open })
    }, { signal })
    handleAction(primary, this.disabled || Boolean(this.#slottedPrimary?.options.disabled), signal, event => {
      if (!dispatch(this, 'action', { event }, { cancelable: true })) event.preventDefault()
    })
    if (this.#trailing instanceof HTMLAnchorElement) {
      this.#trailing.addEventListener('click', event => event.preventDefault(), { signal })
    }
  }

  #syncChrome() {
    if (!this.#group || !this.#trigger || !this.#trailing || !this.#content) return
    const trailingDisabled = this.disabled || !this.menuEnabled || Boolean(this.#trailingOptions?.disabled)
    const appearance = { 'data-variant': this.variant, 'data-size': this.size }
    setAttributes(this.#group, {
      ...appearance, 'data-tone': this.tone === 'error' ? this.tone : undefined, 'data-disabled': this.disabled ? '' : undefined,
    })
    setAttributes(this.#content, {
      align: this.align, 'side-offset': this.sideOffset, 'data-surface': resolveMenuSurface(this.menuLayout, this.menuVibrant),
    })

    const { attributes: trailing } = resolveActionAttributes({
      ...this.#trailingOptions, tone: this.tone, disabled: trailingDisabled,
    })
    setAttributes(this.#trigger, { disabled: trailingDisabled ? '' : undefined })
    setAttributes(this.#trailing, {
      ...trailing, ...appearance,
      'aria-label': this.menuAriaLabel, 'data-m3-action': 'split-button-trailing',
      'data-slot': 'split-button-trailing', 'data-loom-slot': 'split-button-trailing',
    })
    if (this.menuEnabled && this.#trigger.parentNode !== this.#group) {
      this.#trigger.append(this.#trailing)
      this.#group.insertBefore(this.#trigger, this.#content)
    } else if (!this.menuEnabled) {
      if (this.#trailing.parentNode !== this.#group) {
        const wasConnected = this.#trigger.isConnected
        this.#group.insertBefore(this.#trailing, this.#content)
        this.#trigger.remove()
        if (wasConnected) queueMicrotask(() => {
          if (this.isConnected && !this.menuEnabled) this.#syncChrome()
        })
      }
      setAttributes(this.#trailing, { 'aria-expanded': undefined, 'aria-haspopup': undefined, 'aria-controls': undefined })
    }

    const custom = this.#slottedPrimary
    if (custom) {
      const { attributes } = resolveActionAttributes({
        ...custom.options, href: this.href ?? custom.options.href, tone: this.tone,
        type: this.hasAttribute('type') ? this.type : custom.options.type, disabled: this.disabled || custom.options.disabled,
      })
      setAttributes(custom.control, {
        ...attributes, ...appearance, 'data-slot': 'split-button-leading', 'data-m3-action': 'split-button-leading',
      })
      return custom.control
    }
    return this.#primary?.sync({ href: this.href, disabled: this.disabled, type: this.type, tone: this.tone }, appearance)
  }
}

export class LoomSplitButtonMenuItemElement extends LoomElement {
  static override observedAttributes = ['disabled', 'text-value']
  #item?: HTMLElement

  get disabled() { return boolAttr(this, 'disabled') }
  set disabled(value: boolean) { reflectBool(this, 'disabled', value) }
  get textValue() { return strAttr(this, 'text-value') }
  set textValue(value: string | undefined) { reflectStr(this, 'text-value', value) }

  override focus(options?: FocusOptions) { this.#item?.focus(options) }
  override click() { this.#item?.click() }

  protected setup(slots: Slots) {
    const doc = this.ownerDocument
    const slot = 'split-button-menu-item'
    this.#item = doc.createElement('ui-menu-item')
    setAttributes(this.#item, { 'data-slot': slot, 'data-loom-slot': slot })
    this.#item.append(
      ...optionalPart(doc, 'span', `${slot}-leading`, slots.named.get('leading')),
      ...slots.default,
      ...optionalPart(doc, 'span', `${slot}-trailing`, slots.named.get('trailing')),
    )
    const wrapper = doc.createElement('loom-sdk-slots')
    wrapper.append(this.#item)
    this.append(wrapper)
    ensureRipple(doc)
  }

  protected sync(signal: AbortSignal) {
    if (!this.#item) return
    this.#item.toggleAttribute('disabled', this.disabled)
    reflectStr(this.#item, 'label', this.textValue)
    this.#item.addEventListener('select', event => {
      event.stopPropagation()
      if (!dispatch(this, 'select', event instanceof CustomEvent ? event.detail : undefined, { cancelable: true })) {
        event.preventDefault()
      }
    }, { signal })
  }
}

export function defineSplitButtonMenuItem() {
  if (typeof customElements === 'undefined') return
  defineSdkSlots()
  defineElement('loom-split-button-menu-item', LoomSplitButtonMenuItemElement)
}

export function defineSplitButton() {
  if (typeof customElements === 'undefined') return
  defineSplitButtonMenuItem()
  defineMenuViewport()
  defineElement('loom-split-button', LoomSplitButtonElement)
}

declare global {
  interface HTMLElementTagNameMap {
    'loom-split-button': LoomSplitButtonElement
    'loom-split-button-menu-item': LoomSplitButtonMenuItemElement
  }
}
