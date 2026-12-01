import { datePickerKeyOffset } from '../date-picker.js'

export function handleDatePickerChoiceKeydown(event: KeyboardEvent, options: HTMLElement) {
  const Button = options.ownerDocument.defaultView?.HTMLButtonElement
  if (!Button || !(event.target instanceof Button)) return
  const offset = datePickerKeyOffset(event.key, 3)
  if (offset === undefined) return
  event.preventDefault()
  options.querySelector<HTMLButtonElement>(`button[value="${Number(event.target.value) + offset}"]:enabled`)?.focus()
}
