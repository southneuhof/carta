export function bindOnPage(selector: string, bind: (element: HTMLElement) => () => void) {
  const cleanups = new Map<HTMLElement, () => void>()

  function connect() {
    for (const element of document.querySelectorAll<HTMLElement>(selector)) {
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
