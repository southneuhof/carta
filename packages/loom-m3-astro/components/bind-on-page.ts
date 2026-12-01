export function bindOnPage<T extends Element = HTMLElement>(selector: string, bind: (element: T) => () => void) {
  const cleanups = new Map<T, () => void>()
  const observer = new MutationObserver(() => {
    for (const [element, cleanup] of cleanups) {
      if (element.isConnected) continue
      cleanups.delete(element)
      cleanup()
    }
    if (cleanups.size === 0) observer.disconnect()
  })

  function connect() {
    const wasEmpty = cleanups.size === 0
    for (const element of document.querySelectorAll<T>(selector)) {
      if (!cleanups.has(element)) cleanups.set(element, bind(element))
    }
    if (wasEmpty && cleanups.size > 0) observer.observe(document, { childList: true, subtree: true })
  }

  document.addEventListener('astro:before-swap', () => {
    observer.disconnect()
    for (const cleanup of cleanups.values()) cleanup()
    cleanups.clear()
  })
  document.addEventListener('astro:page-load', connect)
  connect()
}
