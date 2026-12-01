export function bindOnPage<T extends Element = HTMLElement>(selector: string, bind: (element: T) => () => void) {
  const cleanups = new Map<T, () => void>()

  function connect() {
    for (const element of document.querySelectorAll<T>(selector)) {
      if (!cleanups.has(element)) cleanups.set(element, bind(element))
    }
  }

  document.addEventListener('astro:before-swap', () => {
    for (const cleanup of cleanups.values()) cleanup()
    cleanups.clear()
  })
  document.addEventListener('astro:page-load', connect)
  connect()
}
