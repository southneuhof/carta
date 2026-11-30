import { TimePicker } from './time-picker.ts'

class TimePickerDialog extends HTMLElement {
  #events?: AbortController

  connectedCallback() {
    const dialog = this.querySelector('dialog')
    const picker = dialog?.querySelector('loom-time-picker')
    const field = picker?.querySelector<HTMLInputElement>('input[type="time"]')
    const committed = this.querySelector<HTMLElement>('[data-time-committed]')
    const value = committed?.querySelector<HTMLInputElement>('input')
    const trigger = this.querySelector<HTMLElement>('.time-picker-trigger')
    if (!dialog || !(picker instanceof TimePicker) || !field || !committed || !value || !trigger) return

    this.#events = new AbortController()
    const { signal } = this.#events
    let opener: HTMLElement | null = null
    trigger.addEventListener('click', event => {
      if (event.defaultPrevented || value.matches(':disabled') || dialog.open || !(event.target instanceof Element)) return
      const button = event.target.closest('button')
      if (!button || button.matches(':disabled')) return
      opener = button
      dialog.showModal()
    }, { signal })
    dialog.addEventListener('beforetoggle', event => {
      if (!(event instanceof ToggleEvent) || event.newState !== 'open') return
      dialog.returnValue = ''
      field.value = value.value
      picker.reset()
    }, { signal })
    dialog.querySelector('[data-time-confirm]')?.addEventListener('click', () => {
      if (value.matches(':disabled') || !field.reportValidity()) return
      const changed = value.value !== field.value
      value.value = field.value
      dialog.close('confirm')
      if (changed) {
        value.dispatchEvent(new Event('input', { bubbles: true }))
        value.dispatchEvent(new Event('change', { bubbles: true }))
      }
      this.dispatchEvent(new CustomEvent('confirm', { bubbles: true, detail: { value: value.value } }))
    }, { signal })
    dialog.querySelector('[data-time-cancel]')?.addEventListener('click', () => dialog.close(), { signal })
    dialog.addEventListener('close', () => {
      opener?.focus()
      opener = null
      if (dialog.returnValue !== 'confirm') this.dispatchEvent(new CustomEvent('cancel', { bubbles: true }))
    }, { signal })
    value.addEventListener('invalid', event => {
      event.preventDefault()
      trigger.querySelector('button')?.focus()
    }, { signal })
    field.addEventListener('input', event => event.stopPropagation(), { signal })
    field.addEventListener('change', event => event.stopPropagation(), { signal })

    trigger.hidden = false
    committed.hidden = true
    if (this.hasAttribute('data-default-open') && !value.matches(':disabled')) dialog.showModal()
  }

  disconnectedCallback() {
    this.#events?.abort()
  }
}

if (!customElements.get('loom-time-picker-dialog')) customElements.define('loom-time-picker-dialog', TimePickerDialog)
