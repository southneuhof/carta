import { resolveActionAttributes } from '@southneuhof/loom-m3-core/contracts'
import { check, close } from '@southneuhof/loom-m3-core/icons'
import type { ChipSelection, ChipVariant } from '@southneuhof/loom-m3-core'
import { boolAttr, createIcon, defineElement, dispatch, ensureRipple, enumAttr, LoomElement, optionalPart, reflectBool, reflectStr, setAttributes, slotPart, strAttr } from '../internal/dom.js'
import type { Slots } from '../internal/dom.js'

const variants: readonly ChipVariant[] = ['assist', 'filter', 'input', 'suggestion']
const selections: readonly ChipSelection[] = ['single', 'multiple', 'none']
const syncSelection = Symbol()
const changeSelection = Symbol()

export class LoomChipElement extends LoomElement {
  static override observedAttributes = ['variant', 'elevated', 'value', 'selected', 'removable', 'disabled', 'aria-label']

  #button = slotPart(this.ownerDocument, 'button', 'chip', [])
  #remove = slotPart(this.ownerDocument, 'button', 'chip-remove', [], { type: 'button', 'aria-label': 'Remove' })
  #leading?: HTMLElement
  #selectedIcon?: HTMLElement
  #label?: HTMLElement

  get variant() { return enumAttr(this, 'variant', variants, 'assist') }
  set variant(value: ChipVariant) { reflectStr(this, 'variant', value) }
  get elevated() { return boolAttr(this, 'elevated') }
  set elevated(value: boolean) { reflectBool(this, 'elevated', value) }
  get value() { return strAttr(this, 'value') }
  set value(value: string | undefined) { reflectStr(this, 'value', value) }
  get selected() {
    const group = this.#group
    if (group && this.value !== undefined) {
      const { value, selection } = group
      if (selection === 'multiple') return Array.isArray(value) && value.includes(this.value)
      if (selection === 'single') return value === this.value
    }
    return boolAttr(this, 'selected')
  }
  set selected(value: boolean) { reflectBool(this, 'selected', value) }
  get removable() { return boolAttr(this, 'removable') }
  set removable(value: boolean) { reflectBool(this, 'removable', value) }
  get disabled() { return boolAttr(this, 'disabled') }
  set disabled(value: boolean) { reflectBool(this, 'disabled', value) }

  get #group() {
    const group = this.closest('loom-chip-group')
    return group instanceof LoomChipGroupElement ? group : null
  }
  get #toggle() { return this.variant === 'filter' || this.variant === 'input' }

  override click() { this.#button.click() }
  override focus(options?: FocusOptions) { this.#button.focus(options) }

  protected setup(slots: Slots) {
    const doc = this.ownerDocument
    ensureRipple(doc)
    this.#selectedIcon = slotPart(doc, 'span', 'chip-selected-icon', slots.named.get('selected-icon') ?? [
      createIcon(check, { 'data-slot': 'chip-check', width: 18, height: 18 }, doc),
    ], { 'aria-hidden': true })
    this.#leading = optionalPart(doc, 'span', 'chip-leading', slots.named.get('leading'), { 'aria-hidden': true })[0]
    this.#label = slotPart(doc, 'span', 'chip-label', slots.default)
    this.#button.append(this.#label, ...optionalPart(doc, 'span', 'chip-trailing', slots.named.get('trailing'), { 'aria-hidden': true }))
    this.#remove.append(...(slots.named.get('remove-icon') ?? [
      createIcon(close, { 'data-slot': 'chip-close', width: 18, height: 18 }, doc),
    ]))
    this.replaceChildren(this.#button)
  }

  protected sync(signal: AbortSignal) {
    if (this.removable) {
      this.dataset.slot = 'chip-field'
      if (this.#remove.parentNode !== this) this.append(this.#remove)
    } else {
      delete this.dataset.slot
      this.#remove.remove()
    }
    this[syncSelection]()
    this.#button.addEventListener('click', event => {
      if (this.#button.disabled || event.defaultPrevented) return
      const group = this.#group
      const value = this.value
      if (group && group.selection !== 'none' && value !== undefined) {
        group[changeSelection](value, this.selected)
        dispatch(this, 'selectedchange', { selected: this.selected })
      } else if (this.#toggle) {
        this.selected = !this.selected
        dispatch(this, 'selectedchange', { selected: this.selected })
      }
    }, { signal })
    this.#remove.addEventListener('click', event => {
      if (event.defaultPrevented || this.#remove.disabled) return
      event.stopPropagation()
      if (!dispatch(this.#remove, 'remove', null, { cancelable: true })) return
      const group = this.#group
      const value = this.value
      const selected = this.selected
      this.remove()
      if (group && group.selection !== 'none' && value !== undefined && selected) group[changeSelection](value, true)
    }, { signal })
  }

  [syncSelection]() {
    if (!this.#label) return
    const group = this.#group
    const disabled = this.disabled || Boolean(group?.disabled)
    const selected = this.selected
    const pressed = this.#toggle || (group && group.selection !== 'none' && this.value !== undefined)
    const { attributes } = resolveActionAttributes({ disabled, selected, ariaPressed: pressed ? selected : undefined })
    setAttributes(this.#button, {
      ...attributes,
      'aria-label': this.ariaLabel,
      'data-variant': this.variant,
      'data-elevated': this.elevated ? '' : undefined,
      'data-state': selected ? 'checked' : 'unchecked',
    })
    this.#remove.disabled = disabled
    this.#remove.toggleAttribute('data-disabled', disabled)

    const showCheck = this.variant === 'filter' && selected
    const icon = showCheck ? this.#selectedIcon : this.#leading
    const hiddenIcon = showCheck ? this.#leading : this.#selectedIcon
    hiddenIcon?.remove()
    if (icon && icon.parentNode !== this.#button) this.#label.before(icon)
  }
}

type ChipGroupValue = string | string[] | null

export class LoomChipGroupElement extends LoomElement {
  static override observedAttributes = ['value', 'selection', 'disabled', 'aria-label']

  get value(): ChipGroupValue {
    const value = this.getAttribute('value')
    if (value === null) return null
    if (value.trimStart().startsWith('[')) {
      try {
        const items: unknown = JSON.parse(value)
        if (Array.isArray(items) && items.every((item): item is string => typeof item === 'string')) return items
      } catch {}
    }
    return this.selection === 'multiple' ? value.split(',').map(item => item.trim()) : value
  }
  set value(value: ChipGroupValue) { reflectStr(this, 'value', Array.isArray(value) ? JSON.stringify(value) : value) }
  get selection() { return enumAttr(this, 'selection', selections, 'none') }
  set selection(value: ChipSelection) { reflectStr(this, 'selection', value) }
  get disabled() { return boolAttr(this, 'disabled') }
  set disabled(value: boolean) { reflectBool(this, 'disabled', value) }

  protected setup() {
    setAttributes(this, { 'data-slot': 'chip-group', role: 'group' })
  }

  protected sync() {
    setAttributes(this, { 'aria-disabled': this.disabled ? true : undefined, 'data-disabled': this.disabled ? '' : undefined })
    for (const chip of this.querySelectorAll('loom-chip')) {
      if (chip instanceof LoomChipElement && chip.closest('loom-chip-group') === this) chip[syncSelection]()
    }
  }

  [changeSelection](item: string, selected: boolean) {
    if (this.selection === 'multiple') {
      const items = this.value
      const current = Array.isArray(items) ? items : []
      this.value = selected ? current.filter(value => value !== item) : [...current, item]
    } else this.value = selected ? null : item
    dispatch(this, 'valuechange', { value: this.value })
  }
}

export function defineChip() { defineElement('loom-chip', LoomChipElement) }
export function defineChipGroup() {
  defineChip()
  defineElement('loom-chip-group', LoomChipGroupElement)
}

declare global {
  interface HTMLElementTagNameMap {
    'loom-chip': LoomChipElement
    'loom-chip-group': LoomChipGroupElement
  }
}
