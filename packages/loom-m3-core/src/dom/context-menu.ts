export function bindContextMenuHold(target: HTMLElement, pressDelay: () => number, disabled: () => boolean) {
  let cancelHold: (() => void) | undefined

  function startHold(event: PointerEvent) {
    if (disabled() || event.defaultPrevented || !event.isPrimary || event.button !== 0) return
    if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return
    const view = target.ownerDocument.defaultView
    if (!view) return

    event.preventDefault()
    cancelHold?.()
    const { clientX, clientY, pointerId, pointerType } = event
    const listeners = new AbortController()
    const timer = view.setTimeout(() => {
      cancelHold?.()
      if (disabled()) return
      target.dispatchEvent(new PointerEvent('contextmenu', {
        bubbles: true, cancelable: true, composed: true, button: 2,
        clientX, clientY, pointerId, pointerType, isPrimary: true,
      }))
    }, pressDelay())

    cancelHold = () => {
      view.clearTimeout(timer)
      listeners.abort()
      cancelHold = undefined
    }

    const options = { signal: listeners.signal }
    const cancelOnRelease = (release: PointerEvent) => {
      if (release.pointerId === pointerId) cancelHold?.()
    }
    target.ownerDocument.addEventListener('pointerup', cancelOnRelease, options)
    target.ownerDocument.addEventListener('pointercancel', cancelOnRelease, options)
    target.ownerDocument.addEventListener('pointermove', move => {
      if (move.pointerId === pointerId && Math.hypot(move.clientX - clientX, move.clientY - clientY) > 10) {
        cancelHold?.()
      }
    }, options)
    view.addEventListener('blur', () => cancelHold?.(), options)
  }

  function preventEarlyContextMenu(event: MouseEvent) {
    if (!('pointerType' in event) || !cancelHold || (event.pointerType !== 'touch' && event.pointerType !== 'pen')) return
    event.preventDefault()
    event.stopImmediatePropagation()
  }
  target.addEventListener('pointerdown', startHold, true)
  target.addEventListener('contextmenu', preventEarlyContextMenu, true)
  return () => {
    target.removeEventListener('pointerdown', startHold, true)
    target.removeEventListener('contextmenu', preventEarlyContextMenu, true)
    cancelHold?.()
  }
}
