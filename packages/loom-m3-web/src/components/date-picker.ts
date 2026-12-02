import '@ui-sdk/web/calendar'
import '@ui-sdk/web/dialog'
import '@ui-sdk/web/popover'
import { availableDatePickerWeek, clampISODate, datePickerFieldDefaults, datePickerMonth, isISODate, requiresDatePickerConfirmation, todayISODate } from '@southneuhof/loom-m3-core/date-picker'
import { resolveFieldState } from '@southneuhof/loom-m3-core/contracts'
import { calendar, close, edit } from '@southneuhof/loom-m3-core/icons'
import type { DatePickerMode, DateRangeUnit, DateSelection } from '@southneuhof/loom-m3-core'
import { boolAttr, createIcon, defineElement, dispatch, ensureRipple, enumAttr, LoomElement, nextId, reflectBool, reflectStr, setAttributes, slotPart, strAttr } from '../internal/dom.js'
import type { Slots } from '../internal/dom.js'
import { bindDatePicker } from '../internal/date-picker-binding.js'
import { dateCalendar } from '../internal/date-picker-calendar.js'
import { dismissButton } from '../internal/overlay.js'
import { rootSlots, sdkPart } from '../internal/sdk-part.js'
import { defineTextField } from './text-field.js'

const modes: readonly DatePickerMode[] = ['docked', 'inline', 'modal', 'modal-input']

abstract class LoomDateControl extends LoomElement {
  static override observedAttributes = [
    'mode', 'label', 'placeholder', 'min-value', 'max-value', 'locale', 'disabled', 'error',
    'supporting-text', 'error-text', 'name', 'required', 'display-value', 'confirm-docked', 'aria-invalid', 'aria-describedby',
  ]
  protected abstract get selection(): DateSelection
  protected abstract get initialValues(): string[]
  protected fields: HTMLInputElement[] = []
  #slots?: Slots
  #parts?: ReturnType<LoomDateControl['render']>
  #layout?: string
  #attributes: (string | undefined)[] = []
  #id = nextId('loom-date-picker')

  get mode() { return enumAttr(this, 'mode', modes, 'inline') }
  set mode(value: DatePickerMode) { reflectStr(this, 'mode', value) }
  get label() { return strAttr(this, 'label', datePickerFieldDefaults(this.selection).label) }
  set label(value: string) { reflectStr(this, 'label', value) }
  get placeholder() { return strAttr(this, 'placeholder', datePickerFieldDefaults(this.selection).placeholder) }
  set placeholder(value: string) { reflectStr(this, 'placeholder', value) }
  get minValue() { return strAttr(this, 'min-value') }
  set minValue(value: string | undefined) { reflectStr(this, 'min-value', value) }
  get maxValue() { return strAttr(this, 'max-value') }
  set maxValue(value: string | undefined) { reflectStr(this, 'max-value', value) }
  get locale() { return strAttr(this, 'locale', 'en-US') }
  set locale(value: string) { reflectStr(this, 'locale', value) }
  get disabled() { return boolAttr(this, 'disabled') }
  set disabled(value: boolean) { reflectBool(this, 'disabled', value) }
  get error() { return boolAttr(this, 'error') }
  set error(value: boolean) { reflectBool(this, 'error', value) }
  get supportingText() { return strAttr(this, 'supporting-text') }
  set supportingText(value: string | undefined) { reflectStr(this, 'supporting-text', value) }
  get errorText() { return strAttr(this, 'error-text') }
  set errorText(value: string | undefined) { reflectStr(this, 'error-text', value) }
  get name() { return strAttr(this, 'name') }
  set name(value: string | undefined) { reflectStr(this, 'name', value) }
  get required() { return boolAttr(this, 'required') }
  set required(value: boolean) { reflectBool(this, 'required', value) }
  get displayValue() { return strAttr(this, 'display-value') }
  set displayValue(value: string | undefined) { reflectStr(this, 'display-value', value) }
  get confirmDocked() { return boolAttr(this, 'confirm-docked', this.selection === 'date') }
  set confirmDocked(value: boolean) { reflectBool(this, 'confirm-docked', value, this.selection === 'date') }

  protected setup(slots: Slots) {
    if (this.querySelector(':scope > [data-date-native]') && this.querySelector(':scope > [data-date-enhanced]')) {
      this.fields = [...this.querySelectorAll<HTMLInputElement>('input[data-date-input]')]
      return
    }
    this.#slots = slots
    ensureRipple(this.ownerDocument)
  }

  protected render(slots: Slots, confirm: boolean) {
    const doc = this.ownerDocument
    const mode = this.mode
    const docked = mode === 'docked'
    const modal = mode === 'modal' || mode === 'modal-input'
    const range = this.selection !== 'date'
    const id = this.#id
    const popupId = id + '-calendar'
    const anchorId = id + '-anchor'
    const makeCalendarIcon = () => createIcon(calendar, { 'data-slot': 'date-picker-calendar-icon', width: 24, height: 24 }, doc)
    const icon = slots.named.get('calendar-icon') ?? [makeCalendarIcon()]
    const native = this.initialValues.map((_, index) => {
      const input = doc.createElement('input')
      setAttributes(input, { type: 'date', id: `${id}-native-${index}`, 'data-date-input': '' })
      const label = doc.createElement('label')
      label.htmlFor = input.id
      return {
        input, label,
        wrapper: slotPart(doc, 'div', '', [label, input], { 'data-date-native': '', 'data-date-committed': '' }),
      }
    })
    const support = slotPart(doc, 'div', 'date-picker-supporting', [], { id: id + '-supporting' })
    const validation = slotPart(doc, 'div', 'date-picker-supporting', [], { id: id + '-validation', 'data-date-validation': '', role: 'status' })
    const calendarParts = dateCalendar(doc, slots, { range, multiMonth: mode === 'modal' && this.selection === 'range', docked })
    const calendarPanel = slotPart(doc, 'div', '', [slotPart(doc, 'div', 'date-picker-calendar', [calendarParts.calendar])], { 'data-date-calendar-panel': '' })
    const popup = modal ? sdkPart(doc, 'ui-dialog-content', 'dialog-content') :
      docked ? sdkPart(doc, 'ui-popover-content', 'popover-content') : doc.createElement('div')
    setAttributes(popup, { id: popupId, 'data-date-popup': '', 'data-selection': this.selection, 'data-mode': mode, 'data-picker': mode === 'inline' ? undefined : 'date' })
    const popupLabel = docked ? slotPart(doc, 'span', '', [], { id: popupId + '-label', hidden: '' }) : undefined
    const label = slotPart(doc, 'span', 'date-picker-label', [])
    const trigger = docked ? slotPart(doc, 'button', 'icon-button', icon, {
      type: 'button', 'data-size': 'xs', 'data-shape': 'round', 'data-variant': 'standard', 'data-m3-action': 'icon-button', 'data-date-trigger': '',
    }) : modal ? slotPart(doc, 'button', 'date-picker-trigger', [label, slotPart(doc, 'span', 'date-picker-value', []), ...icon], {
      type: 'button', 'data-date-trigger': '', 'data-m3-action': 'date-picker-trigger',
    }) : undefined
    let enhanced: HTMLElement = popup
    let overlayTrigger: HTMLElementTagNameMap['ui-popover-trigger' | 'ui-dialog-trigger'] | undefined
    let entry: HTMLElementTagNameMap['loom-text-field'] | undefined
    let title: HTMLElement | undefined
    const drafts: HTMLElementTagNameMap['loom-text-field'][] = []
    if (docked && trigger && popupLabel) {
      const root = doc.createElement('ui-popover')
      overlayTrigger = sdkPart(doc, 'ui-popover-trigger', undefined, [trigger])
      overlayTrigger.slot = 'trailing'
      entry = doc.createElement('loom-text-field')
      setAttributes(entry, { 'data-date-entry': '', autocomplete: 'off', 'input-id': id, form: '' })
      entry.append(overlayTrigger)
      const anchor = slotPart(doc, 'div', '', [entry], { id: anchorId, 'data-date-anchor': '' })
      setAttributes(popup, { anchor: '#' + anchorId, side: 'bottom', align: 'start', 'collision-padding': 8, 'aria-labelledby': popupLabel.id, 'data-menu-shadow': '' })
      popup.hidden = true
      const surface = slotPart(doc, 'div', '', [popupLabel, calendarPanel], { 'data-menu-surface': '' })
      popup.append(slotPart(doc, 'div', '', [surface], { 'data-menu-reveal': '' }))
      root.append(anchor, popup)
      enhanced = root
    } else if (modal && trigger) {
      const root = doc.createElement('ui-dialog')
      root.modal = true
      root.closeOnOutsidePress = true
      overlayTrigger = sdkPart(doc, 'ui-dialog-trigger', undefined, [trigger])
      const backdrop = sdkPart(doc, 'ui-dialog-backdrop', 'dialog-overlay')
      backdrop.hidden = popup.hidden = true
      popup.setAttribute('final-focus', 'trigger')
      title = sdkPart(doc, 'ui-dialog-title', 'dialog-title')
      const modeToggle = slotPart(doc, 'button', 'icon-button', [
        slotPart(doc, 'span', '', [makeCalendarIcon()], { 'data-date-show-calendar': '' }),
        createIcon(edit, { 'data-date-show-input': '', width: 24, height: 24 }, doc),
      ], { type: 'button', 'data-date-mode-toggle': '', 'data-m3-action': 'icon-button', 'data-variant': 'standard', 'data-size': 'xs', 'data-shape': 'round' })
      const header = slotPart(doc, 'header', 'dialog-header', [
        title, slotPart(doc, 'div', '', [
          slotPart(doc, 'p', '', [], { 'data-date-summary': '', 'aria-live': 'polite' }), modeToggle,
        ], { 'data-date-header-row': '' }),
      ])
      const dismissal = dismissButton(doc, 'dialog', [createIcon(close, { width: 24, height: 24 }, doc)])
      for (const _ of this.selection === 'range' ? [0, 1] : [0]) {
        const draft = doc.createElement('loom-text-field')
        setAttributes(draft, { placeholder: 'YYYY-MM-DD', autocomplete: 'off', form: '' })
        drafts.push(draft)
      }
      popup.append(header, dismissal, calendarPanel, slotPart(doc, 'div', '', drafts, { 'data-date-input-panel': '' }))
      root.append(overlayTrigger, backdrop, popup)
      enhanced = root
    } else popup.append(calendarPanel)

    if (confirm) {
      const action = (name: string, marker: string, nodes = [doc.createTextNode(name)]) =>
        slotPart(doc, 'button', 'button', nodes, { type: 'button', [marker]: '', 'data-m3-action': 'button', 'data-variant': 'text', 'data-size': 'sm', 'data-shape': 'round' })
      const buttons = slotPart(doc, 'div', modal ? 'dialog-footer' : 'date-picker-actions', [
        action('Cancel', 'data-date-cancel'),
        slotPart(doc, 'button', 'button', [
          slotPart(doc, 'span', '', [doc.createTextNode('OK')], { 'data-date-regular-confirm': '' }),
          ...range && mode === 'modal' ? [slotPart(doc, 'span', '', [doc.createTextNode('Save')], { 'data-date-fullscreen-confirm': '' })] : [],
        ], { type: 'button', 'data-date-confirm': '', 'data-m3-action': 'button', 'data-variant': 'text', 'data-size': 'sm', 'data-shape': 'round' }),
      ])
      const surface = docked ? popup.querySelector('[data-menu-surface]') : popup
      surface?.append(buttons)
    }

    const wrapped = rootSlots(enhanced)
    wrapped.dataset.dateEnhanced = ''
    this.dataset.slot = 'date-picker'
    this.replaceChildren(...native.map(part => part.wrapper), wrapped, support, validation)
    this.fields = native.map(part => part.input)
    for (const draft of drafts) draft.querySelector('input')?.setAttribute('data-date-draft', '')
    return { native, support, validation, calendarParts, popup, popupLabel, label, trigger, overlayTrigger, entry, title, drafts }
  }

  protected sync(signal: AbortSignal) {
    if (!this.#slots) {
      bindDatePicker.call(this, signal)
      signal.addEventListener('abort', () => this.removeAttribute('data-ready'), { once: true })
      return
    }
    const { selection, mode, locale, disabled, required, name, minValue, maxValue, confirmDocked } = this
    const confirm = requiresDatePickerConfirmation({ mode, selection, confirmDocked })
    const layout = [mode, selection, confirm].join('/')
    const previousValues = this.fields.map(field => field.value)
    const rebuild = this.#layout !== layout
    if (rebuild) {
      this.#parts = this.render(this.#slots, confirm)
      this.#layout = layout
    }
    const parts = this.#parts
    if (!parts) return
    const { native, support, validation, calendarParts, popup, popupLabel, label, trigger, overlayTrigger, entry, title, drafts } = parts
    const state = resolveFieldState({
      error: this.error, errorText: this.errorText, supportingText: this.supportingText, supportingId: support.id,
      ariaInvalid: this.ariaInvalid, ariaDescribedBy: this.getAttribute('aria-describedby'), descriptionId: validation.id,
    })
    setAttributes(this, {
      'data-mode': mode, 'data-selection': selection, lang: locale,
      'data-display-value': this.displayValue, 'data-placeholder': this.placeholder, 'data-invalid': state.invalid ? '' : undefined,
    })
    const fieldLabel = (index: number) => selection === 'date' ? this.label : `${this.label} ${index ? 'end' : 'start'}`
    const initial = this.initialValues
    for (const [index, { label: nativeLabel, input }] of native.entries()) {
      nativeLabel.textContent = fieldLabel(index)
      setAttributes(input, { name, min: minValue, max: maxValue, disabled, required: required ? '' : undefined, 'aria-invalid': state.ariaInvalid, 'aria-describedby': state.describedBy })
      if (rebuild || this.#attributes[index] !== initial[index]) {
        input.defaultValue = initial[index]
        input.value = this.#attributes[index] === initial[index] ? previousValues[index] ?? initial[index] : initial[index]
      }
    }
    this.#attributes = initial
    support.textContent = state.supporting ?? ''
    support.hidden = !state.supporting
    if (mode !== 'inline') popup.setAttribute('aria-label', this.label)
    if (popupLabel) popupLabel.textContent = this.label
    if (title) title.textContent = this.label
    label.textContent = this.label
    if (trigger) {
      const triggerLabel = this.hasAttribute('label') ? `Choose ${this.label.toLowerCase()}` : this.label
      setAttributes(trigger, { disabled, 'aria-label': triggerLabel, 'aria-invalid': mode === 'docked' ? undefined : state.ariaInvalid, 'aria-describedby': state.describedBy })
    }
    if (overlayTrigger) overlayTrigger.disabled = disabled
    if (entry) setAttributes(entry, {
      label: this.label, placeholder: this.placeholder, disabled, error: state.invalid,
      'aria-describedby': state.describedBy, 'aria-invalid': state.ariaInvalid,
    })
    if (required) entry?.querySelector('input')?.setAttribute('aria-required', 'true')
    else entry?.querySelector('input')?.removeAttribute('aria-required')
    for (const [index, draft] of drafts.entries()) setAttributes(draft, { label: fieldLabel(index), disabled })
    const min = isISODate(minValue) ? minValue : undefined
    const max = isISODate(maxValue) ? maxValue : undefined
    setAttributes(calendarParts.calendar, { min, max, locale, disabled })
    if (selection === 'week') calendarParts.calendar.unavailable = date => !availableDatePickerWeek(date, locale, min, max)
    if (rebuild || previousValues[0] !== this.fields[0]?.value) {
      calendarParts.calendar.month = datePickerMonth(clampISODate(this.fields[0]?.value || todayISODate(), min, max))
    }
    calendarParts.update()
    for (const field of entry ? [entry, ...drafts] : drafts) {
      field.addEventListener('valuechange', event => event.stopPropagation(), { signal })
    }
    bindDatePicker.call(this, signal, () => this.publish())
  }

  override disconnectedCallback() {
    super.disconnectedCallback()
    this.removeAttribute('data-ready')
  }

  protected setInitialValue(attribute: string, value: string, index: number) {
    if (this.getAttribute(attribute) === value && this.fields[index]?.value !== value) {
      this.#attributes[index] = undefined
      this.attributeChangedCallback(attribute, null, value)
    } else reflectStr(this, attribute, value)
  }

  protected abstract publish(): void
}

export class LoomDatePickerElement extends LoomDateControl {
  static override observedAttributes = [...LoomDateControl.observedAttributes, 'value']
  protected get selection() { return 'date' as const }
  protected get initialValues() { return [strAttr(this, 'value', '')] }
  get value() { return this.fields[0]?.value ?? this.initialValues[0] }
  set value(value: string) { this.setInitialValue('value', value, 0) }

  protected publish() { dispatch(this, 'valuechange', { value: this.value }) }
}

export class LoomDateRangePickerElement extends LoomDateControl {
  static override observedAttributes = [...LoomDateControl.observedAttributes, 'start', 'end', 'unit']
  protected get selection(): DateSelection { return this.unit === 'week' ? 'week' : 'range' }
  protected get initialValues() { return [strAttr(this, 'start', ''), strAttr(this, 'end', '')] }
  get start() { return this.fields[0]?.value ?? this.initialValues[0] }
  set start(value: string) { this.setInitialValue('start', value, 0) }
  get end() { return this.fields[1]?.value ?? this.initialValues[1] }
  set end(value: string) { this.setInitialValue('end', value, 1) }
  get unit() { return enumAttr(this, 'unit', ['arbitrary', 'week'], 'arbitrary') }
  set unit(value: DateRangeUnit) { reflectStr(this, 'unit', value) }

  protected publish() { dispatch(this, 'valuechange', { start: this.start, end: this.end }) }
}

export async function defineDatePicker() {
  defineTextField()
  defineElement('loom-date-picker', LoomDatePickerElement)
}

export function defineDateRangePicker() {
  defineTextField()
  defineElement('loom-date-range-picker', LoomDateRangePickerElement)
}

declare global {
  interface HTMLElementTagNameMap {
    'loom-date-picker': LoomDatePickerElement
    'loom-date-range-picker': LoomDateRangePickerElement
  }
}
