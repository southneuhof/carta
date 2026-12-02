import '@ui-sdk/web/dialog'
import { timePickerMode } from '@southneuhof/loom-m3-core/icons'
import { inferTimeStep, timeParts } from '@southneuhof/loom-m3-core/time-picker'
import type { HourCycle } from '@southneuhof/loom-m3-core/time-picker'
import type { Orientation, TimePickerMode } from '@southneuhof/loom-m3-core'
import { boolAttr, defineElement, dispatch, ensureRipple, enumAttr, LoomElement, nextId, reflectBool, reflectStr, setAttributes, slotPart, strAttr } from '../internal/dom.js'
import type { Slots } from '../internal/dom.js'
import { rootSlots, sdkPart } from '../internal/sdk-part.js'
import { bindTimePicker } from '../internal/time-picker-binding.js'

export interface TimePicker extends HTMLElement {
  reset(): void
  connectedCallback(): void
  disconnectedCallback(): void
}

const modes: readonly TimePickerMode[] = ['dial', 'input', 'scroll']

abstract class LoomTimeControl extends LoomElement {
  static override observedAttributes = ['value', 'mode', 'locale', 'hour-cycle', 'orientation', 'disabled', 'label', 'name', 'required', 'min', 'max', 'step', 'form']
  protected field?: HTMLInputElement
  protected native = false
  #valueAttribute?: string

  get value() { return this.field?.value ?? strAttr(this, 'value', '00:00') }
  set value(value: string) {
    if (this.field && this.value !== value && this.getAttribute('value') === value) {
      this.field.value = value
      this.attributeChangedCallback('value', null, value)
    } else reflectStr(this, 'value', value)
  }
  get mode() { return enumAttr(this, 'mode', modes, 'dial') }
  set mode(value: TimePickerMode) { reflectStr(this, 'mode', value) }
  get locale() { return strAttr(this, 'locale') }
  set locale(value: string | undefined) { reflectStr(this, 'locale', value) }
  get hourCycle(): HourCycle | undefined {
    const cycle = this.getAttribute('hour-cycle')
    return cycle === '12' ? 12 : cycle === '24' ? 24 : undefined
  }
  set hourCycle(value: HourCycle | undefined) { reflectStr(this, 'hour-cycle', value) }
  get orientation() { return enumAttr(this, 'orientation', ['vertical', 'horizontal'], 'vertical') }
  set orientation(value: Orientation) { reflectStr(this, 'orientation', value) }
  get label() { return strAttr(this, 'label', 'Time picker') }
  set label(value: string) { reflectStr(this, 'label', value) }
  get disabled() { return boolAttr(this, 'disabled') }
  set disabled(value: boolean) { reflectBool(this, 'disabled', value) }
  get name() { return strAttr(this, 'name') }
  set name(value: string | undefined) { reflectStr(this, 'name', value) }
  get required() { return boolAttr(this, 'required') }
  set required(value: boolean) { reflectBool(this, 'required', value) }

  protected syncField(field: HTMLInputElement) {
    const value = strAttr(this, 'value', '00:00')
    setAttributes(field, {
      disabled: this.disabled, name: this.name, min: this.getAttribute('min'), max: this.getAttribute('max'),
      step: this.getAttribute('step') ?? inferTimeStep(value), form: this.getAttribute('form'),
      required: this.required ? '' : undefined,
    })
    if (this.#valueAttribute !== value) {
      field.defaultValue = value
      field.value = value
      this.#valueAttribute = value
    }
  }
}

export class LoomTimePickerElement extends LoomTimeControl implements TimePicker {
  #slots?: Slots
  #parts?: ReturnType<LoomTimePickerElement['render']>
  #visualMode?: TimePickerMode
  #reset?: () => void
  #reflectingMode = false

  reset() { this.#reset?.() }

  protected setup(slots: Slots) {
    const nativeField = this.querySelector<HTMLInputElement>('[data-time-native] input')
    if (nativeField && this.querySelector('[data-time-enhanced]')) {
      this.field = nativeField
      return
    }
    this.native = true
    this.#slots = slots
    ensureRipple(this.ownerDocument)
  }

  protected render(slots: Slots, visualMode: TimePickerMode) {
    const doc = this.ownerDocument
    const field = this.field ?? doc.createElement('input')
    this.field = field
    setAttributes(field, { type: 'time', id: field.id || nextId('loom-time-picker'), 'data-slot': 'time-picker-hour-input' })
    const label = doc.createElement('label')
    label.htmlFor = field.id
    const native = slotPart(doc, 'div', '', [label, field], { 'data-time-native': '' })
    const error = slotPart(doc, 'p', 'time-picker-input-error', [], { id: field.id + '-error', role: 'status', hidden: '' })
    const separator = () => slotPart(doc, 'span', 'time-picker-separator', [doc.createTextNode(':')], { 'aria-hidden': true })
    const inputs = timeParts.map(part => slotPart(doc, 'input', `time-picker-${part}-input`, [], {
      type: 'text', inputmode: 'numeric', maxlength: 2, autocomplete: 'off', spellcheck: false, form: '',
      'aria-label': part === 'hour' ? 'Hour' : 'Minute', 'aria-describedby': error.id,
    }))
    const entry = slotPart(doc, 'div', 'time-picker-pair', [inputs[0], separator(), inputs[1]], { 'data-time-entry': '', hidden: '' })
    const controls = slotPart(doc, 'div', 'time-picker-controls', [entry])
    const buttons: HTMLButtonElement[] = []
    if (visualMode !== 'input') {
      const controlsByPart = timeParts.map(part => {
        const label = part === 'hour' ? 'Hour' : 'Minute'
        if (visualMode === 'scroll') return slotPart(doc, 'div', 'time-picker-wheel', [], { role: 'spinbutton', 'aria-label': label })
        const button = slotPart(doc, 'button', `time-picker-${part}`, [], { type: 'button', 'aria-label': label })
        buttons.push(button)
        return button
      })
      controls.append(slotPart(doc, 'div', 'time-picker-pair', [controlsByPart[0], separator(), controlsByPart[1]], { 'data-time-visual': '', hidden: '' }))
    }
    const periods = [0, 1].map(() => slotPart(doc, 'button', 'time-picker-period', [], { type: 'button' }))
    buttons.push(...periods)
    controls.append(slotPart(doc, 'div', 'time-picker-period-group', periods, { role: 'group', 'aria-label': 'Day period', hidden: '' }))
    const enhanced = slotPart(doc, 'div', 'time-picker-content', [controls], { 'data-time-enhanced': '', hidden: '' })
    if (visualMode === 'dial') {
      const hand = slotPart(doc, 'div', 'time-picker-dial-hand', [
        slotPart(doc, 'span', 'time-picker-dial-center', []),
        slotPart(doc, 'span', 'time-picker-dial-arm', []),
        slotPart(doc, 'span', 'time-picker-dial-indicator', [slotPart(doc, 'span', 'time-picker-dial-tick', [])]),
        slotPart(doc, 'span', '', [], { 'data-time-dial-labels': '' }),
      ], { 'aria-hidden': true })
      enhanced.append(slotPart(doc, 'div', 'time-picker-dial', [hand], { role: 'slider', hidden: '' }))
    }
    const actions = slots.named.get('actions') ?? []
    if (visualMode !== 'input') {
      const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg')
      setAttributes(svg, { ...timePickerMode.svg, width: 24, height: 24, 'aria-hidden': true })
      for (const [name, attributes] of Object.entries(timePickerMode.paths)) {
        const path = doc.createElementNS(svg.namespaceURI, 'path')
        setAttributes(path, { ...attributes, 'data-time-icon': name })
        svg.append(path)
      }
      const toggle = slotPart(doc, 'button', 'icon-button', [svg], {
        type: 'button', 'data-time-mode-toggle': '', 'data-m3-action': 'icon-button',
        'data-variant': 'standard', 'data-shape': 'round', 'data-size': 'sm', hidden: '',
      })
      buttons.push(toggle)
      this.replaceChildren(native, enhanced, error, slotPart(doc, 'div', 'time-picker-actions', [toggle, ...actions]))
    } else {
      this.replaceChildren(native, enhanced, error, ...(actions.length ? [slotPart(doc, 'div', 'time-picker-actions', actions)] : []))
    }
    return { field, label, inputs, buttons }
  }

  override attributeChangedCallback(name: string, previous: string | null, value: string | null) {
    if (!this.#reflectingMode) super.attributeChangedCallback(name, previous, value)
  }

  protected sync(signal: AbortSignal) {
    if (!this.#slots) {
      this.#reset = bindTimePicker.call(this, signal)
      return
    }
    const mode = this.mode
    const visual = mode === 'input' ? this.#visualMode ?? 'input' : mode
    if (this.#visualMode !== visual) {
      this.#parts = this.render(this.#slots, visual)
      this.#visualMode = visual
    }
    if (!this.#parts) return
    const { field, label, inputs, buttons } = this.#parts
    this.syncField(field)
    label.textContent = this.label
    setAttributes(this, {
      'data-slot': 'time-picker', role: 'group', 'aria-label': this.label,
      lang: this.locale, 'data-orientation': this.orientation, 'data-time-mode': visual, 'data-hour-cycle': this.hourCycle,
    })
    for (const input of inputs) setAttributes(input, { disabled: this.disabled, 'aria-required': this.required ? true : undefined })
    for (const button of buttons) button.disabled = this.disabled
    this.#reset = bindTimePicker.call(this, signal, {
      mode,
      onValue: value => dispatch(this, 'valuechange', { value }),
      onMode: mode => {
        this.#reflectingMode = true
        try {
          this.mode = mode
        } finally {
          this.#reflectingMode = false
        }
        dispatch(this, 'modechange', { mode })
      },
    })
  }

  override disconnectedCallback() {
    super.disconnectedCallback()
    this.#reset = undefined
  }
}

export class LoomTimePickerDialogElement extends LoomTimeControl {
  static override observedAttributes = [...LoomTimeControl.observedAttributes, 'open', 'cancel-label', 'confirm-label']
  #dialog?: HTMLElementTagNameMap['ui-dialog']
  #trigger?: HTMLElementTagNameMap['ui-dialog-trigger']
  #fallbackTrigger?: HTMLButtonElement
  #content?: HTMLElementTagNameMap['ui-dialog-content']
  #label?: HTMLLabelElement
  #cancel?: HTMLButtonElement
  #confirm?: HTMLButtonElement
  #syncingOpen = false

  get open() { return this.#dialog?.open ?? boolAttr(this, 'open') }
  set open(value: boolean) {
    if (this.native || !this.#dialog) reflectBool(this, 'open', value)
    else if (this.#dialog.isConnected && this.open !== value && !(value && this.field?.matches(':disabled'))) {
      this.#syncingOpen = true
      try {
        this.#dialog.open = value
      } finally {
        this.#syncingOpen = false
      }
    }
  }
  override get label() { return strAttr(this, 'label', 'Select time') }
  override set label(value: string) { reflectStr(this, 'label', value) }
  get cancelLabel() { return strAttr(this, 'cancel-label', 'Cancel') }
  set cancelLabel(value: string) { reflectStr(this, 'cancel-label', value) }
  get confirmLabel() { return strAttr(this, 'confirm-label', 'OK') }
  set confirmLabel(value: string) { reflectStr(this, 'confirm-label', value) }

  protected setup(slots: Slots) {
    const existing = this.querySelector('ui-dialog')
    if (existing) {
      this.#dialog = existing
      this.field = this.querySelector<HTMLInputElement>('[data-time-committed] input') ?? undefined
      return
    }
    this.native = true
    const doc = this.ownerDocument
    ensureRipple(doc)
    this.dataset.slot = 'time-picker-dialog'
    const action = (variant: 'text' | 'filled') => slotPart(doc, 'button', 'button', [], {
      type: 'button', 'data-m3-action': 'button', 'data-variant': variant, 'data-size': 'sm', 'data-shape': 'round',
    })
    this.#cancel = action('text')
    this.#confirm = action('text')
    this.#confirm.dataset.timeConfirm = ''
    const close = sdkPart(doc, 'ui-dialog-close', undefined, [this.#cancel])
    close.setAttribute('value', 'cancel')
    const actions = slotPart(doc, 'div', 'dialog-footer', [close, this.#confirm], { slot: 'actions' })
    const picker = doc.createElement('loom-time-picker')
    setAttributes(picker, { required: '', form: '', mode: this.mode, value: this.value })
    picker.append(actions)
    const triggerNodes = slots.named.get('trigger') ?? [this.#fallbackTrigger = action('filled')]
    this.#trigger = sdkPart(doc, 'ui-dialog-trigger', undefined, triggerNodes)
    const trigger = slotPart(doc, 'div', '', [this.#trigger], { 'data-time-trigger': '', hidden: '' })
    this.#dialog = doc.createElement('ui-dialog')
    this.#dialog.modal = true
    this.#dialog.closeOnOutsidePress = true
    const backdrop = sdkPart(doc, 'ui-dialog-backdrop', 'dialog-overlay')
    this.#content = sdkPart(doc, 'ui-dialog-content', 'dialog-content', [
      slotPart(doc, 'div', 'dialog-body', [picker]),
    ])
    this.#content.dataset.picker = 'time'
    this.#content.dataset.variant = 'basic'
    this.#content.finalFocus = 'trigger'
    this.#content.keepMounted = true
    backdrop.hidden = this.#content.hidden = true
    this.#dialog.append(trigger, backdrop, this.#content)
    const field = this.field = doc.createElement('input')
    setAttributes(field, { id: nextId('loom-time-dialog-value'), type: 'time' })
    this.#label = doc.createElement('label')
    this.#label.htmlFor = field.id
    const committed = slotPart(doc, 'div', '', [this.#label, field], { 'data-time-committed': '' })
    this.replaceChildren(committed, rootSlots(this.#dialog))
  }

  protected sync(signal: AbortSignal) {
    if (this.native) this.#bind(signal)
    else queueMicrotask(() => {
      if (!signal.aborted) this.#bind(signal)
    })
  }

  #bind(signal: AbortSignal) {
    const dialog = this.#dialog
    const picker = dialog?.querySelector('loom-time-picker')
    const field = picker?.querySelector<HTMLInputElement>('input[type="time"]')
    const committed = this.querySelector<HTMLElement>('[data-time-committed]')
    const value = this.field
    const trigger = this.querySelector<HTMLElement>('[data-time-trigger]')
    if (!dialog || !picker || typeof picker.reset !== 'function' || !field || !committed || !value || !trigger) return

    if (this.native) {
      this.syncField(value)
      if (this.#label) this.#label.textContent = this.label
      if (this.#fallbackTrigger) {
        this.#fallbackTrigger.textContent = this.label
        this.#fallbackTrigger.disabled = this.disabled
      }
      if (this.#trigger) this.#trigger.disabled = this.disabled
      if (this.#content) this.#content.setAttribute('aria-label', this.label)
      if (this.#cancel) this.#cancel.textContent = this.cancelLabel
      if (this.#confirm) {
        this.#confirm.textContent = this.confirmLabel
        this.#confirm.disabled = this.disabled
      }
      setAttributes(picker, {
        label: this.label, locale: this.locale, 'hour-cycle': this.hourCycle, orientation: this.orientation,
        disabled: this.disabled, min: this.getAttribute('min'), max: this.getAttribute('max'),
        step: this.getAttribute('step') ?? inferTimeStep(value.value),
      })
      picker.mode = this.mode
    }

    dialog.addEventListener('openchange', event => {
      if (event.target !== dialog) return
      const { value: open, returnValue } = event.detail
      if (open && value.matches(':disabled')) {
        event.preventDefault()
        return
      }
      if (open) {
        field.value = value.value
        if (this.native) picker.mode = this.mode
        picker.reset()
      }
      if (this.native) event.stopPropagation()
      if (this.#syncingOpen) return
      queueMicrotask(() => {
        if (signal.aborted || event.defaultPrevented) return
        if (this.native) {
          reflectBool(this, 'open', open)
          dispatch(this, 'openchange', { open })
        } else this.dispatchEvent(new CustomEvent('openchange', { detail: { value: open } }))
        if (!open && returnValue !== 'confirm') dispatch(this, 'cancel')
      })
    }, { signal })
    dialog.querySelector('[data-time-confirm]')?.addEventListener('click', () => {
      if (value.matches(':disabled') || !field.reportValidity() || !dialog.api.close({ returnValue: 'confirm' })) return
      const changed = value.value !== field.value
      value.value = field.value
      if (changed) {
        value.dispatchEvent(new Event('input', { bubbles: true }))
        value.dispatchEvent(new Event('change', { bubbles: true }))
        if (this.native) dispatch(this, 'valuechange', { value: value.value })
      }
      dispatch(this, 'confirm', { value: value.value })
    }, { signal })
    value.addEventListener('invalid', event => {
      event.preventDefault()
      dialog.api.focus()
    }, { signal })
    field.addEventListener('input', event => event.stopPropagation(), { signal })
    field.addEventListener('change', event => event.stopPropagation(), { signal })
    if (this.native) {
      picker.addEventListener('valuechange', event => event.stopPropagation(), { signal })
      picker.addEventListener('modechange', event => event.stopPropagation(), { signal })
    }
    trigger.hidden = false
    committed.hidden = true
    if (this.native) {
      const open = boolAttr(this, 'open') && !this.disabled
      if (dialog.open !== open) dialog.open = open
    } else if (this.hasAttribute('data-default-open')) this.open = true
  }
}

export function defineTimePicker() { defineElement('loom-time-picker', LoomTimePickerElement) }

export async function defineTimePickerDialog() {
  defineTimePicker()
  defineElement('loom-time-picker-dialog', LoomTimePickerDialogElement)
}

declare global {
  interface HTMLElementTagNameMap {
    'loom-time-picker': LoomTimePickerElement
    'loom-time-picker-dialog': LoomTimePickerDialogElement
  }
}
