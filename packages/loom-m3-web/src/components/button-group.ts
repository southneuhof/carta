import type { ActionShape, ActionSize, ActionTone, ButtonGroupType, ButtonGroupVariant, Orientation } from '@southneuhof/loom-m3-core'
import { actionShapes, actionSizes, actionTones } from '../internal/action.js'
import { boolAttr, defineElement, dispatch, ensureRipple, enumAttr, LoomElement, nextId, optionalPart, reflectBool, reflectStr, setAttributes, slotPart, strAttr } from '../internal/dom.js'
import type { Slots } from '../internal/dom.js'

type GroupValue = string | string[] | null
const types: readonly ButtonGroupType[] = ['single', 'multiple', 'none']
const variants: readonly ButtonGroupVariant[] = ['standard', 'connected']
const orientations: readonly Orientation[] = ['horizontal', 'vertical']
const itemSelector = 'button:is([data-m3-action="button-group-item"], [data-slot="button-group-item"]:not([data-m3-action]))'
const disabledSelector = ':disabled, [aria-disabled="true"]'
const updateItem = Symbol()
const refreshGroup = Symbol()
const selectItem = Symbol()

function parseValues(value: string, multiple: boolean): string[] {
  if (value.trimStart().startsWith('[')) {
    try {
      const parsed: unknown = JSON.parse(value)
      if (Array.isArray(parsed) && parsed.every((item): item is string => typeof item === 'string')) return parsed
    } catch {}
  }
  return multiple ? value.split(',').map(item => item.trim()).filter(Boolean) : [value]
}

function selectionValue(item: HTMLButtonElement) {
  return item.dataset.selectionValue ?? item.value
}

function setSelection(item: HTMLButtonElement, selected: boolean) {
  setAttributes(item, {
    'aria-pressed': selected,
    'data-selected': selected,
    'data-state': selected ? 'on' : 'off',
  })
}

export class LoomButtonGroupElement extends LoomElement {
  static override observedAttributes = ['variant', 'size', 'type', 'orientation', 'disabled', 'value']
  #legacy = false
  #requested?: string[]
  #observer?: MutationObserver

  get variant() { return enumAttr(this, this.#legacy && !this.hasAttribute('variant') ? 'data-variant' : 'variant', variants, 'standard') }
  set variant(value: ButtonGroupVariant) { reflectStr(this, 'variant', value) }
  get size() { return enumAttr(this, this.#legacy && !this.hasAttribute('size') ? 'data-size' : 'size', actionSizes, 'sm') }
  set size(value: ActionSize) { reflectStr(this, 'size', value) }
  get type() { return enumAttr(this, this.#legacy && !this.hasAttribute('type') ? 'data-selection' : 'type', types, 'single') }
  set type(value: ButtonGroupType) { reflectStr(this, 'type', value) }
  get orientation() {
    return enumAttr(this, this.#legacy && !this.hasAttribute('orientation') ? 'data-orientation' : 'orientation', orientations, 'horizontal')
  }
  set orientation(value: Orientation) { reflectStr(this, 'orientation', value) }
  get disabled() { return boolAttr(this, 'disabled', this.#legacy && boolAttr(this, 'data-disabled')) }
  set disabled(value: boolean) { reflectBool(this, 'disabled', value, this.#legacy && boolAttr(this, 'data-disabled')) }

  get value(): GroupValue {
    if (this.type === 'none') return null
    const buttons = this.#items()
    const values = buttons.length ? this.#selectedValues(buttons) : this.#requested ?? []
    return this.type === 'multiple' ? [...values] : values[0] ?? null
  }

  set value(value: GroupValue) {
    if (this.#legacy) {
      this.#requested = Array.isArray(value) ? [...value] : value === null ? [] : [value]
      this[refreshGroup]()
      return
    }

    const literal = typeof value === 'string' && (value.trimStart().startsWith('[') || (this.type === 'multiple' && value.includes(',')))
    const attribute = Array.isArray(value) ? JSON.stringify(value) : literal ? JSON.stringify([value]) : value
    if (attribute === this.getAttribute('value')) {
      if (attribute === null) {
        this.#requested = []
        this[refreshGroup]()
      }
    } else {
      reflectStr(this, 'value', attribute)
    }
  }

  override attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null) {
    if (oldValue !== newValue && (name === 'type' || name === 'value')) {
      const value = this.getAttribute('value')
      if (value !== null) this.#requested = parseValues(value, this.type === 'multiple')
      else if (name === 'value') this.#requested = []
    }
    super.attributeChangedCallback(name, oldValue, newValue)
  }

  override disconnectedCallback() {
    this.#observer?.disconnect()
    super.disconnectedCallback()
  }

  protected setup() {
    this.#legacy = this.dataset.slot === 'button-group' && this.hasAttribute('data-selection')
    if (this.#legacy && this.#requested === undefined && this.dataset.value) {
      this.#requested = parseValues(this.dataset.value, this.type === 'multiple')
    }
    this.dataset.slot = 'button-group'
    ensureRipple(this.ownerDocument)
    this.#observer = new MutationObserver(() => this[refreshGroup]())
  }

  protected sync(signal: AbortSignal) {
    if (!this.#legacy) {
      setAttributes(this, {
        role: this.getAttribute('role') ?? 'group',
        'data-variant': this.variant,
        'data-size': this.size,
        'data-selection': this.type,
        'data-orientation': this.orientation,
        'data-disabled': this.disabled ? '' : undefined,
      })
    }

    this[refreshGroup]()
    this.#observer?.observe(this, { childList: true })
    this.addEventListener('click', this.#click, { signal })
    this.addEventListener('keydown', this.#keydown, { signal })
  }

  [refreshGroup]() {
    const items = this.#items()
    const type = this.type
    if (this.#legacy && type === 'none') return

    let selected = false
    for (const item of items) {
      const owner = item.parentElement
      if (owner instanceof LoomButtonGroupItemElement) owner[updateItem](item, this)

      if (type === 'none') {
        item.removeAttribute('tabindex')
        continue
      }
      const pressed: boolean = (this.#requested?.includes(selectionValue(item)) ?? item.dataset.selected === 'true') &&
        (type === 'multiple' || !selected)
      setSelection(item, pressed)
      selected ||= pressed
    }
    if (type === 'none') return
    const enabled = this.#enabled(items)
    const selectedItem = enabled.find(item => item.dataset.selected === 'true')
    this.#tabStop(items, selectedItem ?? enabled[0])
  }

  [selectItem](item: HTMLButtonElement, selected: boolean) {
    if (this.type === 'none') return
    const value = selectionValue(item)
    const values = this.#selectedValues(this.#items())
    if (this.type === 'single') {
      if (selected) this.value = value
      else if (values.includes(value)) this.value = null
    } else this.value = selected ? [...new Set([...values, value])] : values.filter(entry => entry !== value)
  }

  #items() {
    return [...this.querySelectorAll<HTMLButtonElement>(itemSelector)]
      .filter(item => item.closest('loom-button-group') === this)
  }

  #enabled(items: HTMLButtonElement[]) {
    return this.disabled ? [] : items.filter(item => !item.matches(disabledSelector))
  }

  #selectedValues(items: HTMLButtonElement[]) {
    const selected = items.filter(item => item.dataset.selected === 'true').map(selectionValue)
    if (this.#legacy || !this.#requested) return selected
    return [...new Set(this.#requested.filter(value => selected.includes(value)))]
  }

  #tabStop(items: HTMLButtonElement[], target?: HTMLButtonElement) {
    for (const item of items) item.tabIndex = item === target ? 0 : -1
  }

  #click = (event: MouseEvent) => {
    if (this.type === 'none' || event.defaultPrevented || !(event.target instanceof Element)) return
    const item = event.target.closest('button')
    const items = this.#items()
    if (!item || !this.#enabled(items).includes(item)) return

    this[selectItem](item, item.dataset.selected !== 'true')
    this.#tabStop(items, item)
    if (this.#legacy) {
      dispatch(this, 'valuechange', { value: this.value ?? undefined }, { composed: false })
    } else {
      dispatch(this, 'valuechange', { value: this.value })
    }
  }

  #keydown = (event: KeyboardEvent) => {
    if (this.type === 'none' || (!this.#legacy && event.defaultPrevented)) return
    const items = this.#items()
    const buttons = this.#enabled(items)
    const index = buttons.findIndex(button => button === event.target)
    if (index < 0) return

    const horizontal = this.orientation === 'horizontal'
    const rtl = getComputedStyle(this).direction === 'rtl'
    const previous = horizontal ? (rtl ? 'ArrowRight' : 'ArrowLeft') : 'ArrowUp'
    const next = horizontal ? (rtl ? 'ArrowLeft' : 'ArrowRight') : 'ArrowDown'
    const offset = event.key === previous ? -1 : event.key === next ? 1 : 0
    const target = event.key === 'Home' ? buttons[0] : event.key === 'End' ? buttons.at(-1) :
      offset ? buttons[(index + offset + buttons.length) % buttons.length] : undefined
    if (!target) return
    event.preventDefault()
    this.#tabStop(items, target)
    target.focus()
  }
}

export class LoomButtonGroupItemElement extends LoomElement {
  static override observedAttributes = ['value', 'disabled', 'selected', 'variant', 'shape', 'tone', 'aria-label']
  #button?: HTMLButtonElement
  #id?: string

  get value() { return strAttr(this, 'value') }
  set value(value: string | undefined) { reflectStr(this, 'value', value) }
  get disabled() { return boolAttr(this, 'disabled') }
  set disabled(value: boolean) { reflectBool(this, 'disabled', value) }
  get selected() {
    const pressed = this.#button?.getAttribute('aria-pressed')
    return pressed == null ? boolAttr(this, 'selected') : pressed === 'true'
  }
  set selected(value: boolean) {
    if (value !== boolAttr(this, 'selected')) reflectBool(this, 'selected', value)
    else {
      const group = this.#group()
      if (group && this.#button) group[selectItem](this.#button, value)
    }
  }
  get variant() { return enumAttr(this, 'variant', variants, this.#group()?.variant ?? 'standard') }
  set variant(value: ButtonGroupVariant) { reflectStr(this, 'variant', value) }
  get shape() { return enumAttr(this, 'shape', actionShapes, 'round') }
  set shape(value: ActionShape) { reflectStr(this, 'shape', value) }
  get tone() { return enumAttr(this, 'tone', actionTones, 'default') }
  set tone(value: ActionTone) { reflectStr(this, 'tone', value) }

  override attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null) {
    if (name === 'selected' && newValue !== oldValue && this.#button && this.isConnected) {
      this.#group()?.[selectItem](this.#button, boolAttr(this, 'selected'))
    }
    super.attributeChangedCallback(name, oldValue, newValue)
  }

  override focus(options?: FocusOptions) { this.#button?.focus(options) }
  override click() { this.#button?.click() }

  protected setup(slots: Slots) {
    const doc = this.ownerDocument
    const icon = 'button-group-item-icon'
    const hidden = { 'aria-hidden': true }
    const button = slotPart(doc, 'button', 'button-group-item', [
      ...optionalPart(doc, 'span', icon, slots.named.get('leading'), hidden),
      ...slots.default,
      ...optionalPart(doc, 'span', icon, slots.named.get('trailing'), hidden),
    ], { type: 'button', 'data-m3-action': 'button-group-item' })
    this.#id = nextId('loom-button-group-item')
    this.#button = button
    button.dataset.selected = String(boolAttr(this, 'selected'))
    this.append(button)
    ensureRipple(doc)
  }

  protected sync() {
    if (!this.#button) return
    const group = this.#group()
    if (group) group[refreshGroup]()
    else this[updateItem](this.#button)
  }

  [updateItem](button: HTMLButtonElement, group?: LoomButtonGroupElement) {
    button.disabled = this.disabled || Boolean(group?.disabled)
    button.value = this.value ?? ''
    setAttributes(button, {
      'aria-label': this.ariaLabel,
      'data-selection-value': this.value === undefined ? this.#id : undefined,
      'data-disabled': button.disabled ? '' : undefined,
      'data-variant': group?.variant === 'connected' ? group.variant : this.variant,
      'data-size': group?.size ?? 'sm',
      'data-orientation': group?.orientation ?? 'horizontal',
      'data-shape': this.shape,
      'data-tone': this.tone === 'error' ? this.tone : undefined,
    })
    if (!group || group.type === 'none') {
      if (this.hasAttribute('selected')) setSelection(button, boolAttr(this, 'selected'))
      else setAttributes(button, { 'aria-pressed': undefined, 'data-selected': undefined, 'data-state': undefined })
      button.removeAttribute('tabindex')
    }
  }

  #group() {
    const group = this.closest('loom-button-group')
    return group instanceof LoomButtonGroupElement ? group : undefined
  }
}

export function defineButtonGroupItem() {
  defineElement('loom-button-group-item', LoomButtonGroupItemElement)
}

export function defineButtonGroup() {
  defineButtonGroupItem()
  defineElement('loom-button-group', LoomButtonGroupElement)
}

declare global {
  interface HTMLElementTagNameMap {
    'loom-button-group': LoomButtonGroupElement
    'loom-button-group-item': LoomButtonGroupItemElement
  }
}
