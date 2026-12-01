import type { UiDialogElement } from '@ui-sdk/web/dialog'
import { defineTimePicker, type TimePicker } from './time-picker.js'

export async function defineTimePickerDialog() {
  await import('@ui-sdk/web/dialog')
  defineTimePicker()

  if (customElements.get('loom-time-picker-dialog')) return

  class TimePickerDialog extends HTMLElement {
    #events?: AbortController
    #dialog?: UiDialogElement
    #settingOpen = false

    get open() {
      return this.#dialog?.open ?? false
    }

    set open(value: boolean) {
      const dialog = this.#dialog
      if (!dialog?.isConnected || dialog.open === value) return
      if (value && this.querySelector('[data-time-committed] input:disabled')) return

      this.#settingOpen = true
      try {
        dialog.open = value
      } finally {
        this.#settingOpen = false
      }
    }

    connectedCallback() {
      const dialog = this.querySelector<UiDialogElement>('ui-dialog')
      const picker = dialog?.querySelector<TimePicker>('loom-time-picker')
      const field = picker?.querySelector<HTMLInputElement>('input[type="time"]')
      const committed = this.querySelector<HTMLElement>('[data-time-committed]')
      const value = committed?.querySelector<HTMLInputElement>('input')
      const trigger = this.querySelector<HTMLElement>('[data-time-trigger]')
      if (!dialog || !picker || typeof picker.reset !== 'function' || !field || !committed || !value || !trigger) return

      this.#dialog = dialog
      this.#events = new AbortController()
      const { signal } = this.#events
      dialog.addEventListener('openchange', event => {
        const { value: open, returnValue } = event.detail
        if (open && value.matches(':disabled')) {
          event.preventDefault()
          return
        }
        if (open) {
          field.value = value.value
          picker.reset()
        }
        if (this.#settingOpen) return
        queueMicrotask(() => {
          if (signal.aborted || event.defaultPrevented) return
          this.dispatchEvent(new CustomEvent('openchange', { detail: { value: open } }))
          if (!open && returnValue !== 'confirm') this.dispatchEvent(new CustomEvent('cancel', { bubbles: true }))
        })
      }, { signal })
      dialog.querySelector('[data-time-confirm]')?.addEventListener('click', () => {
        if (value.matches(':disabled') || !field.reportValidity() || !dialog.api.close({ returnValue: 'confirm' })) return
        const changed = value.value !== field.value
        value.value = field.value
        if (changed) {
          value.dispatchEvent(new Event('input', { bubbles: true }))
          value.dispatchEvent(new Event('change', { bubbles: true }))
        }
        this.dispatchEvent(new CustomEvent('confirm', { bubbles: true, detail: { value: value.value } }))
      }, { signal })
      value.addEventListener('invalid', event => {
        event.preventDefault()
        dialog.api.focus()
      }, { signal })
      field.addEventListener('input', event => event.stopPropagation(), { signal })
      field.addEventListener('change', event => event.stopPropagation(), { signal })

      trigger.hidden = false
      committed.hidden = true
      if (this.hasAttribute('data-default-open')) this.open = true
    }

    disconnectedCallback() {
      this.#events?.abort()
      this.#dialog = undefined
    }
  }

  customElements.define('loom-time-picker-dialog', TimePickerDialog)
}
