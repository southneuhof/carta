import { resolveToggleAttributes } from '@southneuhof/loom-m3-core/contracts'

const installed = new WeakSet<Document>()

export function installActionToggle(root = document) {
  if (installed.has(root)) return
  installed.add(root)

  const { Element, HTMLButtonElement } = root.defaultView ?? window
  root.addEventListener('click', event => {
    if (event.defaultPrevented || !(event.target instanceof Element)) return
    const button = event.target.closest('button[data-toggle]:not([data-loom-control])')
    if (!(button instanceof HTMLButtonElement) || button.matches(':disabled, [aria-disabled="true"]')) return
    const action = button.dataset.m3Action ?? button.dataset.slot
    if (action !== 'button' && action !== 'icon-button') return
    const { nextSelected } = resolveToggleAttributes({ selected: button.getAttribute('aria-pressed') === 'true' })
    const selected = String(nextSelected)
    button.setAttribute('aria-pressed', selected)
    button.dataset.selected = selected
  })
}
