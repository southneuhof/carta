export function bindDockedSearch(anchor: HTMLElement, changeOpen: (open: boolean) => void) {
  const input = anchor.querySelector('[data-slot="search-bar-input"]')
  if (!(input instanceof HTMLInputElement)) return

  const listeners = new AbortController()
  const { signal } = listeners
  let restoring = false

  const open = () => {
    if (!restoring && !input.disabled) changeOpen(true)
  }

  const close = () => {
    changeOpen(false)
    restoring = true
    input.focus()
    restoring = false
  }

  for (const type of ['focus', 'click', 'input']) input.addEventListener(type, open, { signal })
  anchor.querySelector('[data-search-view-dismiss]')?.addEventListener('click', close, { signal })
  const document = anchor.ownerDocument
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !anchor.hasAttribute('data-search-open') || event.isComposing) return
    const results = document.getElementById(input.getAttribute('aria-controls') ?? '')
    if (!(event.target instanceof Node) || (!anchor.contains(event.target) && !results?.contains(event.target))) return
    event.preventDefault()
    event.stopPropagation()
    close()
  }, { signal, capture: true })

  if (document.activeElement === input) open()

  return () => listeners.abort()
}

export function isDockedSearchInteraction(
  anchor: HTMLElement | null,
  reason: string,
  event: Event | undefined,
) {
  return (reason === 'outside-press' || reason === 'focus-out')
    && event?.target instanceof Node
    && Boolean(anchor?.contains(event.target))
}
