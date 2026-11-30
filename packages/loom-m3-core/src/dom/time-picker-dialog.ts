import { TimePicker } from './time-picker'

class TimePickerDialog extends HTMLElement {
  #events?: AbortController
  #dialog?: HTMLDialogElement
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
      if (value) dialog.showModal()
      else dialog.close()
    } finally {
      this.#settingOpen = false
    }
  }

  connectedCallback() {
    const dialog = this.querySelector('dialog')
    const picker = dialog?.querySelector('loom-time-picker')
    const field = picker?.querySelector<HTMLInputElement>('input[type="time"]')
    const committed = this.querySelector<HTMLElement>('[data-time-committed]')
    const value = committed?.querySelector<HTMLInputElement>('input')
    const trigger = this.querySelector<HTMLElement>('.time-picker-trigger')
    if (!dialog || !(picker instanceof TimePicker) || !field || !committed || !value || !trigger) return

    this.#dialog = dialog
    this.#events = new AbortController()
    const { signal } = this.#events
    let opener: HTMLElement | null = null
    let announceOpen = false
    const quietCloses: boolean[] = []
    const notifyOpen = (open: boolean) => this.dispatchEvent(new CustomEvent('openchange', { detail: { value: open } }))
    trigger.addEventListener('click', event => {
      if (event.defaultPrevented || value.matches(':disabled') || dialog.open || !(event.target instanceof Element)) return
      const button = event.target.closest('button')
      if (!button || button.matches(':disabled')) return
      opener = button
      dialog.showModal()
    }, { signal })
    dialog.addEventListener('beforetoggle', event => {
      if (!(event instanceof ToggleEvent)) return
      if (event.newState === 'open') {
        announceOpen = !this.#settingOpen
        dialog.returnValue = ''
        field.value = value.value
        picker.reset()
      } else {
        quietCloses.push(this.#settingOpen)
      }
    }, { signal })
    dialog.addEventListener('toggle', event => {
      if (!(event instanceof ToggleEvent) || event.newState !== 'open' || !announceOpen) return
      announceOpen = false
      notifyOpen(true)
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
      if (quietCloses.shift()) return
      const confirmed = dialog.returnValue === 'confirm'
      notifyOpen(false)
      if (!confirmed) {
        this.dispatchEvent(new CustomEvent('cancel', { bubbles: true }))
      }
    }, { signal })
    value.addEventListener('invalid', event => {
      event.preventDefault()
      trigger.querySelector('button')?.focus()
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

if (!customElements.get('loom-time-picker-dialog')) customElements.define('loom-time-picker-dialog', TimePickerDialog)
