import { endOfWeek, firstDayOfWeek, startOfWeek } from '@ui-sdk/core/date'
import type { UiCalendarElement } from '@ui-sdk/web/calendar'

type Dates = string | [string, string] | null

class DatePicker extends HTMLElement {
  #events?: AbortController
  #resetFrame = 0

  connectedCallback() {
    const calendar = this.querySelector<UiCalendarElement>('ui-calendar')
    const popup = this.querySelector<HTMLElement>('[data-date-popup]')
    const trigger = this.querySelector<HTMLButtonElement>('[data-slot="date-picker-trigger"]')
    const display = this.querySelector('[data-slot="date-picker-value"]')
    const validation = this.querySelector('[data-date-validation]')
    const confirm = this.querySelector<HTMLButtonElement>('[data-slot="date-picker-confirm"]')
    const cancel = this.querySelector<HTMLButtonElement>('[data-slot="date-picker-cancel"]')
    const fields = Array.from(this.querySelectorAll<HTMLInputElement>('input[data-date-input]'))
    const [start] = fields
    const drafts = [...this.querySelectorAll<HTMLInputElement>('input[data-date-draft]')]
    if (!start) return

    this.#events = new AbortController()
    const { signal } = this.#events
    const read = ([first, last]: HTMLInputElement[]): Dates => {
      last?.setCustomValidity(first.valueAsNumber > last.valueAsNumber ? 'Enter an end date on or after the start date.' : '')
      if (!first.value || !first.validity.valid || (last && !last.value)) return null
      return last ? (last.validity.valid ? [first.value, last.value] : null) : first.value
    }
    const readFields = () => read(fields)
    const updateDisplay = () => {
      const committed = readFields()
      if (validation && fields.every(field => field.validity.valid)) validation.textContent = ''
      if (display) {
        display.textContent = this.dataset.displayValue ?? (Array.isArray(committed) ? committed.join(' – ') : committed ?? this.dataset.placeholder ?? '')
      }
    }
    const setDraft = (value: Dates) => {
      if (calendar) calendar.value = value
      if (confirm) confirm.disabled = !value || start.disabled
    }
    const readDraft = () => {
      const value = read(drafts)
      if (confirm) confirm.disabled = !value || start.disabled
      return value
    }
    const resetDraft = () => {
      if (drafts.length) {
        for (const [index, field] of drafts.entries()) field.value = fields[index].value
        return readDraft()
      }
      const value = readFields()
      setDraft(value)
      return value
    }
    let draft: Dates
    const commit = (value: Dates) => {
      const values = Array.isArray(value) ? value : [value ?? '']
      const changed = fields.filter((field, index) => field.value !== (values[index] ?? ''))
      fields.forEach((field, index) => { field.value = values[index] ?? '' })
      updateDisplay()
      for (const field of changed) {
        field.dispatchEvent(new Event('input', { bubbles: true }))
        field.dispatchEvent(new Event('change', { bubbles: true }))
      }
    }
    const close = () => {
      if (popup instanceof HTMLDialogElement) popup.close()
      else if (popup?.matches(':popover-open')) popup.hidePopover()
      trigger?.focus()
    }
    start.form?.addEventListener('reset', () => {
      cancelAnimationFrame(this.#resetFrame)
      this.#resetFrame = requestAnimationFrame(() => {
        draft = resetDraft()
        updateDisplay()
      })
    }, { signal })
    for (const field of fields) {
      field.addEventListener('input', updateDisplay, { signal })
      field.addEventListener('change', () => {
        draft = resetDraft()
        updateDisplay()
      }, { signal })
      if (drafts.length) field.addEventListener('invalid', event => {
        event.preventDefault()
        if (validation) validation.textContent = field.validationMessage
        trigger?.focus()
      }, { signal })
    }
    updateDisplay()
    if ((!calendar && !drafts.length) || !popup) return

    this.setAttribute('data-ready', '')
    const week = this.dataset.selection === 'week'
    draft = resetDraft()
    if (popup instanceof HTMLDialogElement) {
      trigger?.addEventListener('click', () => {
        if (!popup.open && !start.matches(':disabled')) popup.showModal()
      }, { signal })
      popup.addEventListener('close', () => trigger?.focus(), { signal })
    }
    popup.addEventListener('beforetoggle', event => {
      if (!(event instanceof ToggleEvent)) return
      const open = event.newState === 'open'
      if (open) {
        draft = resetDraft()
        if (calendar && start.value) calendar.month = start.value.slice(0, 7)
      }
      trigger?.setAttribute('aria-expanded', String(open))
    }, { signal })
    for (const field of drafts) field.addEventListener('input', () => {
      draft = readDraft()
    }, { signal })
    calendar?.addEventListener('anchorchange', event => {
      const date = event.detail?.value
      if (typeof date !== 'string' || start.disabled) return
      if (!week) {
        if (confirm) confirm.disabled = true
        return
      }

      event.preventDefault()
      const firstDay = firstDayOfWeek(this.lang)
      const first = startOfWeek(date, firstDay)
      const last = endOfWeek(date, firstDay)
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
      if (confirm) confirm.disabled = !draft
      else if (draft) {
        commit(draft)
        if (trigger) queueMicrotask(close)
      }
    }, { signal })
    confirm?.addEventListener('click', () => {
      if (drafts.length) draft = readDraft()
      if (!draft || start.disabled) return
      commit(draft)
      close()
    }, { signal })
    cancel?.addEventListener('click', close, { signal })
  }

  disconnectedCallback() {
    this.#events?.abort()
    cancelAnimationFrame(this.#resetFrame)
  }
}

if (!customElements.get('loom-date-picker')) customElements.define('loom-date-picker', DatePicker)
