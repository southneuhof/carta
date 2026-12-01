export function shouldPreventSearchTriggerLink(event: MouseEvent): boolean {
  if (event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return false
  const target = event.target
  return target instanceof Element && target.closest('a[href]') !== null
}

export function clearSearchInput(input: HTMLInputElement): boolean {
  if (input.disabled || input.readOnly || input.matches(':disabled')) return false
  const Input = input.ownerDocument.defaultView?.InputEvent ?? InputEvent
  input.value = ''
  input.focus()
  input.dispatchEvent(new Input('input', { bubbles: true, composed: true }))
  return true
}
