import '@ui-sdk/web/menu'
import { MENU_SIDE_OFFSET, SUBMENU_SIDE_OFFSET } from '@southneuhof/loom-m3-core/contracts'
import { check, submenuChevron } from '@southneuhof/loom-m3-core/icons'
import { boolAttr, createIcon, dispatch, ensureRipple, nextId, optionalPart, reflectBool, reflectStr, setAttributes, slotPart, strAttr } from './dom.js'
import type { Slots } from './dom.js'
import { KeyedAttribute, valueKey } from './keyed-value.js'
import { LoomMenuSurface } from './menu-surface.js'
import { direction, LoomOpenRoot, LoomSdkPart, sdkPart } from './sdk-part.js'

export class LoomMenuRoot extends LoomOpenRoot<'ui-menu'> {
  static override observedAttributes = [...LoomOpenRoot.observedAttributes, 'dir', 'modal']
  protected readonly tag = 'ui-menu'

  get modal() { return boolAttr(this, 'modal') }
  set modal(value: boolean) { reflectBool(this, 'modal', value) }

  protected override configure() {
    super.configure()
    reflectStr(this.sdk, 'dir', direction(this))
    reflectStr(this.sdk, 'modal', this.hasAttribute('modal') ? String(this.modal) : undefined)
  }
}

export class LoomMenuSub extends LoomOpenRoot<'ui-menu-sub'> {
  protected readonly tag = 'ui-menu-sub'

  protected override configure() {
    super.configure()
    this.sdk.dataset.loomMenuSub = ''
  }

  protected override mount() { this.replaceChildren(this.sdk) }
}

export abstract class LoomMenuPanel<K extends 'ui-menu-content' | 'ui-menu-sub-content'> extends LoomMenuSurface<K> {
  static override observedAttributes = [...LoomMenuSurface.observedAttributes, 'loop']
  protected override readonly viewportSlot = 'menu-viewport'
  protected override readonly triggerSelector = 'ui-menu-trigger > :is(button, a, [role="button"])'

  get loop() { return boolAttr(this, 'loop') }
  set loop(value: boolean) { reflectBool(this, 'loop', value) }

  protected override connectSurface(root: Element) {
    root.setAttribute('loop', String(this.loop))
  }
}

export class LoomMenuPanelContent extends LoomMenuPanel<'ui-menu-content'> {
  protected readonly tag = 'ui-menu-content'
  protected readonly offset = MENU_SIDE_OFFSET
  protected override readonly defaultSide = 'bottom'
  protected override readonly defaultAlign = 'start'
}

export class LoomMenuSubPanel extends LoomMenuPanel<'ui-menu-sub-content'> {
  protected readonly tag = 'ui-menu-sub-content'
  protected readonly offset = SUBMENU_SIDE_OFFSET
  protected override readonly defaultAlign = 'start'
}

type RadioValue = string | number | bigint | object | null

type Item = 'ui-menu-item' | 'ui-menu-checkbox-item' | 'ui-menu-radio-item' | 'ui-menu-sub-trigger'

export abstract class LoomMenuEntry<K extends Item> extends LoomSdkPart<K> {
  static override observedAttributes = ['disabled', 'text-value', 'value', 'close-on-select', 'aria-label']

  get disabled() { return boolAttr(this, 'disabled') }
  set disabled(value: boolean) { reflectBool(this, 'disabled', value) }
  get textValue() { return strAttr(this, 'text-value') }
  set textValue(value: string | undefined) { reflectStr(this, 'text-value', value) }
  protected get entryValue() { return strAttr(this, 'value') }
  protected get visualSlot() { return this.slotName }

  protected override render(slots: Slots) {
    const doc = this.ownerDocument
    this.sdk.append(
      ...optionalPart(doc, 'span', `${this.visualSlot}-leading`, slots.named.get('leading'), { 'aria-hidden': true }),
      ...slots.default,
      ...optionalPart(doc, 'span', `${this.visualSlot}-trailing`, slots.named.get('trailing')),
    )
    ensureRipple(doc)
  }

  protected override configure() {
    setAttributes(this.sdk, {
      disabled: this.disabled, label: this.textValue, value: this.entryValue, 'aria-label': this.ariaLabel,
      'close-on-select': this.tag === 'ui-menu-sub-trigger' ? undefined : boolAttr(this, 'close-on-select', true),
    })
  }
}

export class LoomMenuAction extends LoomMenuEntry<'ui-menu-item'> {
  protected readonly tag = 'ui-menu-item'

  protected override listen(signal: AbortSignal) {
    this.sdk.addEventListener('select', event => {
      if (event.target !== this.sdk) return
      if (!dispatch(this, 'select', event instanceof CustomEvent ? event.detail : undefined, { cancelable: true })) event.preventDefault()
    }, { signal })
  }
}

export class LoomMenuCheck extends LoomMenuEntry<'ui-menu-checkbox-item'> {
  static override observedAttributes = [...LoomMenuEntry.observedAttributes, 'checked']
  protected readonly tag = 'ui-menu-checkbox-item'
  #key?: string
  #indicator!: HTMLElement

  get checked(): boolean | 'indeterminate' {
    return this.getAttribute('checked') === 'indeterminate' ? 'indeterminate' : boolAttr(this, 'checked')
  }

  set checked(value: boolean | 'indeterminate') {
    reflectStr(this, 'checked', value === 'indeterminate' ? value : value ? '' : null)
  }

  protected override render(slots: Slots) {
    super.render(slots)
    const doc = this.ownerDocument
    this.#indicator = slotPart(doc, 'span', `${this.slotName}-indicator`,
      slots.named.get('indicator') ?? [createIcon(check, { width: 24, height: 24 }, doc)], { 'aria-hidden': true })
    this.sdk.append(this.#indicator)
  }

  protected override get entryValue() {
    this.#key ??= nextId('loom-menu-check')
    return super.entryValue ?? this.#key
  }

  protected override configure() {
    super.configure()
    const { checked } = this
    reflectStr(this.sdk, 'checked', String(checked === true))
    this.#indicator.hidden = checked === false
  }

  protected override listen(signal: AbortSignal) {
    if (this.checked === 'indeterminate') {
      const applyMixed = () => {
        if (this.sdk.getAttribute('aria-checked') !== 'mixed') this.sdk.setAttribute('aria-checked', 'mixed')
        reflectStr(this.sdk, 'data-state', 'indeterminate')
      }
      const observer = new MutationObserver(applyMixed)
      observer.observe(this.sdk, { attributeFilter: ['aria-checked', 'data-state'] })
      signal.addEventListener('abort', () => observer.disconnect(), { once: true })
      applyMixed()
    }
    this.sdk.addEventListener('checkedchange', event => {
      if (event.target !== this.sdk || !(event instanceof CustomEvent) || typeof event.detail?.value !== 'boolean') return
      this.checked = event.detail.value
      dispatch(this, 'checkedchange', { checked: this.checked })
    }, { signal })
  }
}

export class LoomMenuRadioChoices extends LoomSdkPart<'ui-menu-radio-group'> {
  static override observedAttributes = ['value']
  protected readonly tag = 'ui-menu-radio-group'
  #value = new KeyedAttribute<RadioValue>(this, 'value')

  get value() {
    const value = this.#value.value
    return value === undefined ? '' : value
  }
  set value(value: RadioValue | undefined) {
    this.#value.set(value)
    if (this.sdk) this.configure()
  }

  protected override configure() { this.sdk.value = valueKey(this.value) }

  protected override listen(signal: AbortSignal) {
    this.sdk.addEventListener('valuechange', event => {
      if (event.target !== this.sdk || !(event instanceof CustomEvent) || typeof event.detail?.value !== 'string') return
      const items = this.querySelectorAll('loom-menu-radio-item, loom-context-menu-radio-item')
      const selected = Array.from(items).find(item => item instanceof LoomMenuRadioChoice &&
        item.closest('ui-menu-radio-group') === this.sdk && valueKey(item.value) === event.detail.value)
      if (selected instanceof LoomMenuRadioChoice) {
        this.value = selected.value
        dispatch(this, 'valuechange', { value: this.value })
      }
    }, { signal })
  }
}

export class LoomMenuRadioChoice extends LoomMenuEntry<'ui-menu-radio-item'> {
  protected readonly tag = 'ui-menu-radio-item'
  #value = new KeyedAttribute<RadioValue>(this, 'value')

  get value() { return this.#value.value }
  set value(value: RadioValue | undefined) {
    this.#value.set(value)
    if (this.sdk) this.configure()
  }
  protected override get entryValue() { return valueKey(this.value) }

  protected override render(slots: Slots) {
    super.render(slots)
    const doc = this.ownerDocument
    const indicator = sdkPart(doc, 'ui-menu-item-indicator', `${this.slotName}-indicator`,
      slots.named.get('indicator') ?? [createIcon(check, { width: 24, height: 24 }, doc)])
    indicator.setAttribute('aria-hidden', 'true')
    this.sdk.append(indicator)
  }
}

export class LoomMenuSubAction extends LoomMenuEntry<'ui-menu-sub-trigger'> {
  protected readonly tag = 'ui-menu-sub-trigger'

  protected override render(slots: Slots) {
    super.render(slots)
    const doc = this.ownerDocument
    this.sdk.dataset.m3Action = this.slotName
    this.sdk.append(slotPart(doc, 'span', `${this.slotName}-icon`,
      slots.named.get('trailing-icon') ?? [createIcon(submenuChevron, { width: 18, height: 18 }, doc)], { 'aria-hidden': true }))
  }
}

export class LoomMenuSection extends LoomSdkPart<'ui-menu-group'> { protected readonly tag = 'ui-menu-group' }
export class LoomMenuSectionLabel extends LoomSdkPart<'ui-menu-group-label'> { protected readonly tag = 'ui-menu-group-label' }
export class LoomMenuDivider extends LoomSdkPart<'ui-menu-separator'> { protected readonly tag = 'ui-menu-separator' }
