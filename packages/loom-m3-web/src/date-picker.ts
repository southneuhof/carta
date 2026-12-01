import { isISODate } from '@ui-sdk/core/date'
import type { UiCalendarElement } from '@ui-sdk/web/calendar'
import { dateFieldValue, datePickerWeek, formatDatePickerSummary, parseDatePickerInput, type DatePickerValue } from '@southneuhof/loom-m3-core'

type Dates = DatePickerValue | null

export async function defineDatePicker() {
  await import('@ui-sdk/web/calendar')

  if (customElements.get('loom-date-picker')) return

  class DatePicker extends HTMLElement {
    #events?: AbortController
    #resetFrame = 0

    connectedCallback() {
      const calendar = this.querySelector<UiCalendarElement>('ui-calendar')
      const popup = this.querySelector<HTMLElement>('[data-date-popup]')
      const modal = this.querySelector('ui-dialog')
      const docked = this.querySelector('ui-popover')
      const dockedContent = this.querySelector('ui-popover-content')
      const anchor = this.querySelector('[data-date-anchor]')
      const trigger = this.querySelector<HTMLButtonElement>('[data-date-trigger]')
      const entry = this.querySelector<HTMLInputElement>('[data-date-entry]')
      const display = this.querySelector('[data-slot="date-picker-value"]')
      const validation = this.querySelector('[data-date-validation]')
      const confirm = this.querySelector<HTMLButtonElement>('[data-date-confirm]')
      const cancel = this.querySelector<HTMLButtonElement>('[data-date-cancel]')
      const modeToggle = this.querySelector<HTMLButtonElement>('[data-date-mode-toggle]')
      const inputPanel = this.querySelector<HTMLElement>('[data-date-input-panel]')
      const calendarPanel = this.querySelector<HTMLElement>('[data-date-calendar-panel]')
      const summary = this.querySelector<HTMLElement>('[data-date-summary]')
      const fields = Array.from(this.querySelectorAll<HTMLInputElement>('input[data-date-input]'))
      const [start] = fields
      const drafts = [...this.querySelectorAll<HTMLInputElement>('input[data-date-draft]')]
      if (!start || !popup || (!calendar && !drafts.length)) return
      const overlay = modal ?? docked

      this.#events = new AbortController()
      const { signal } = this.#events
      const selection = this.dataset.selection === 'week' ? 'week' : fields.length === 2 ? 'range' : 'date'
      const startsInInput = this.dataset.mode === 'modal-input'
      const parseInput = (text: string) => parseDatePickerInput(text, {
        selection,
        locale: this.lang,
        min: start.min,
        max: start.max,
      })
      const invalidMessage = selection === 'date' ? 'Enter a valid date.' : 'Enter a valid date range.'
      let inputView = startsInInput
      let editing = false
      let committing = false
      const read = ([first, last]: HTMLInputElement[]): Dates => {
        last?.setCustomValidity(first.valueAsNumber > last.valueAsNumber ? 'Enter an end date on or after the start date.' : '')
        if (!first.value || !first.validity.valid || (last && !last.value)) return null
        return last ? (last.validity.valid ? [first.value, last.value] : null) : first.value
      }
      const readFields = () => read(fields)
      const clearValidation = () => {
        if (validation) validation.textContent = ''
        entry?.setCustomValidity('')
        entry?.setAttribute('aria-invalid', String(this.hasAttribute('data-invalid')))
      }
      const updateDisplay = () => {
        const committed = readFields()
        const text = this.dataset.displayValue ?? dateFieldValue(committed)
        if (fields.every(field => field.validity.valid)) clearValidation()
        if (display) {
          display.textContent = text || this.dataset.placeholder || ''
          display.toggleAttribute('data-placeholder', !text)
        }
        if (entry && !editing) entry.value = entry === this.ownerDocument.activeElement ? dateFieldValue(committed) : text
      }
      const setCandidate = (value: Dates) => {
        if (confirm) confirm.disabled = !value || start.disabled
        if (summary) {
          summary.textContent = formatDatePickerSummary(value, selection, this.lang)
        }
      }
      const setDraft = (value: Dates) => {
        if (calendar) calendar.value = value
        setCandidate(value)
      }
      const readDraft = () => {
        const values = drafts.map(field => field.value.trim())
        const value = parseInput(values.join(' – ')) ?? null
        for (const [index, field] of drafts.entries()) {
          const invalid = Boolean(values[index] && !isISODate(values[index])) ||
            (!value && values.every(Boolean) && index === drafts.length - 1)
          field.setAttribute('aria-invalid', String(invalid))
        }
        setCandidate(value)
        return value
      }
      const syncDraftInputs = (value: Dates) => {
        const values = Array.isArray(value) ? value : [value ?? '']
        for (const [index, field] of drafts.entries()) field.value = values[index] ?? ''
      }
      const setInputView = (next: boolean) => {
        inputView = next
        if (!(modeToggle && inputPanel && calendarPanel)) return
        inputPanel.hidden = !next
        calendarPanel.hidden = next
        popup.dataset.dateView = next ? 'input' : 'calendar'
        modeToggle.setAttribute('aria-label', next ? 'Switch to calendar' : 'Switch to text input')
      }
      let draft = readFields()
      const resetDraft = () => {
        draft = readFields()
        setDraft(draft)
        syncDraftInputs(draft)
        if (inputView) readDraft()
      }
      const commit = (value: Dates) => {
        const values = Array.isArray(value) ? value : [value ?? '']
        const changed = fields.filter((field, index) => field.value !== (values[index] ?? ''))
        fields.forEach((field, index) => { field.value = values[index] ?? '' })
        updateDisplay()
        committing = true
        for (const field of changed) {
          field.dispatchEvent(new Event('input', { bubbles: true }))
          field.dispatchEvent(new Event('change', { bubbles: true }))
        }
        committing = false
      }
      const close = () => overlay?.api.setOpen(false)
      start.form?.addEventListener('reset', event => {
        cancelAnimationFrame(this.#resetFrame)
        this.#resetFrame = requestAnimationFrame(() => {
          if (event.defaultPrevented) return
          clearValidation()
          resetDraft()
          updateDisplay()
        })
      }, { signal })
      for (const field of fields) {
        field.addEventListener('input', updateDisplay, { signal })
        field.addEventListener('change', () => {
          if (!committing) resetDraft()
          updateDisplay()
        }, { signal })
        field.addEventListener('invalid', event => {
          event.preventDefault()
          if (validation) validation.textContent = field.validationMessage
          const focusTarget = entry ?? trigger ?? calendar?.querySelector<HTMLElement>('[tabindex="0"]')
          focusTarget?.focus()
        }, { signal })
      }
      updateDisplay()

      if (modal) {
        const viewport = this.dataset.mode === 'modal' ? this.ownerDocument.defaultView?.matchMedia('(max-width: 599px)') : undefined
        const backdrop = modal.querySelector('ui-dialog-backdrop')
        const updateVariant = () => {
          const fullscreen = Boolean(viewport?.matches)
          const variant = fullscreen ? 'fullscreen' : 'basic'
          popup.dataset.variant = variant
          popup.toggleAttribute('data-show-close', fullscreen)
          if (backdrop) backdrop.dataset.variant = variant
          popup.classList.toggle('m3-dialog-motion', !fullscreen)
          backdrop?.classList.toggle('m3-scrim-motion', !fullscreen)
        }
        updateVariant()
        viewport?.addEventListener('change', updateVariant, { signal })
      }
      if (entry && docked && dockedContent) {
        const open = (event: Event, initialFocus: 'auto' | 'none') => {
          if (docked.open || entry.matches(':disabled')) return
          dockedContent.initialFocus = initialFocus
          docked.api.setOpen(true, { event })
        }
        entry.addEventListener('click', event => open(event, 'none'), { signal })
        entry.addEventListener('keydown', event => {
          if (event.altKey && event.key === 'ArrowDown') {
            event.preventDefault()
            if (docked.open) {
              const target = popup.querySelector<HTMLElement>('[role="grid"] [tabindex="0"]') ?? popup
              target.focus()
            } else open(event, 'auto')
          }
        }, { signal })
        entry.addEventListener('focus', () => {
          if (!entry.validity.customError) entry.value = dateFieldValue(readFields())
        }, { signal })
        entry.addEventListener('blur', () => {
          if (!entry.validity.customError) entry.value = this.dataset.displayValue ?? dateFieldValue(readFields())
        }, { signal })
        entry.addEventListener('input', () => {
          const value = parseInput(entry.value)
          if (value === undefined) {
            entry.setCustomValidity(invalidMessage)
            entry.setAttribute('aria-invalid', 'true')
            if (validation) validation.textContent = invalidMessage
            setCandidate(null)
            return
          }
          clearValidation()
          draft = value
          setDraft(value)
          if (calendar && value) calendar.month = (Array.isArray(value) ? value[0] : value).slice(0, 7)
          editing = true
          commit(value)
          editing = false
        }, { signal })
      }
      overlay?.addEventListener('openchange', event => {
        if (!(event instanceof CustomEvent) || typeof event.detail?.value !== 'boolean') return
        const { value: open, reason, event: source } = event.detail
        if (!open) {
          const target = reason === 'focus-out' && source instanceof FocusEvent ? source.relatedTarget : source?.target
          if ((reason === 'focus-out' || reason === 'outside-press') && target instanceof Node && anchor?.contains(target)) {
            event.preventDefault()
          }
          return
        }
        if (dockedContent && reason === 'trigger-press') dockedContent.initialFocus = 'auto'
        setInputView(startsInInput)
        resetDraft()
        if (calendar && start.value) calendar.month = start.value.slice(0, 7)
      }, { signal })
      modeToggle?.addEventListener('click', () => {
        if (inputView) {
          draft = readDraft() ?? draft
          setInputView(false)
          setDraft(draft)
        } else {
          syncDraftInputs(draft)
          setInputView(true)
          readDraft()
        }
      }, { signal })
      const confirmDraft = () => {
        const value = inputView ? readDraft() : draft
        if (!value || start.disabled || confirm?.disabled) return
        commit(value)
        close()
      }
      for (const field of drafts) field.addEventListener('input', readDraft, { signal })
      inputPanel?.addEventListener('keydown', event => {
        if (event.key !== 'Enter') return
        event.preventDefault()
        confirmDraft()
      }, { signal })
      calendar?.addEventListener('anchorchange', event => {
        const date = event.detail?.value
        if (typeof date !== 'string' || start.disabled) return
        if (selection !== 'week') {
          if (confirm) confirm.disabled = true
          if (summary) summary.textContent = `${formatDatePickerSummary(date, selection, this.lang)} – End date`
          return
        }

        event.preventDefault()
        const [first, last] = datePickerWeek(date, this.lang)
        if ((start.min && first < start.min) || (start.max && last > start.max)) return
        draft = [first, last]
        setDraft(draft)
        if (!confirm) {
          commit(draft)
          if (trigger) queueMicrotask(close)
        }
      }, { signal })
      calendar?.addEventListener('valuechange', event => {
        if (start.disabled || !event.detail) return
        const value = event.detail.value
        if (Array.isArray(value) && value.length !== 2) return
        draft = typeof value === 'string' || value === null ? value :
          typeof value[0] === 'string' && typeof value[1] === 'string' ? [value[0], value[1]] : null
        if (confirm) setCandidate(draft)
        else if (draft) {
          commit(draft)
          if (trigger) queueMicrotask(close)
        }
      }, { signal })
      confirm?.addEventListener('click', confirmDraft, { signal })
      cancel?.addEventListener('click', close, { signal })
      resetDraft()
      const show = () => {
        if (!signal.aborted) this.setAttribute('data-ready', '')
      }
      if (overlay) void customElements.whenDefined(overlay.localName).then(show)
      else show()
    }

    disconnectedCallback() {
      this.#events?.abort()
      cancelAnimationFrame(this.#resetFrame)
      this.removeAttribute('data-ready')
    }
  }

  customElements.define('loom-date-picker', DatePicker)
}
