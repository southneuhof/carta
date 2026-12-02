import type { ComboboxQueryChangeReason, UiComboboxElement } from '@ui-sdk/web/combobox'

const blurReasons = new Set<ComboboxQueryChangeReason>(['outside-press', 'focus-out', 'window-blur', 'escape-key', 'anchor-hidden'])

interface Options {
  openOnFocus: boolean
  openOnClick: boolean
  preserveQueryOnBlur: boolean
  preserveQueryOnSelect: boolean
  resetValueOnClear: boolean
}

export function bindComboboxBehavior(host: HTMLElement, combobox: UiComboboxElement, options: Options, signal: AbortSignal) {
  const open = (event: Event) => {
    if (event.target instanceof HTMLInputElement && event.target.closest('ui-combobox') === combobox && !event.target.disabled && !combobox.open) {
      combobox.api.setOpen(true)
    }
  }
  if (options.openOnFocus) host.addEventListener('focusin', open, { signal })
  if (options.openOnClick) host.addEventListener('click', open, { signal })

  combobox.addEventListener('querychange', event => {
    const { reason } = event.detail
    if ((options.preserveQueryOnSelect && reason === 'item-press') || (options.preserveQueryOnBlur && blurReasons.has(reason))) {
      event.preventDefault()
    }
  }, { signal })

  if (!options.resetValueOnClear) {
    combobox.addEventListener('valuechange', event => {
      if (event.defaultPrevented || event.detail.reason !== 'clear-press') return
      event.preventDefault()
      combobox.api.setQuery('', { reason: 'clear-press', event: event.detail.event })
    }, { signal })
  }
}
