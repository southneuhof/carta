export function mountDemo(selector: string, bind: (demo: Element) => void) {
  const bound = new WeakSet<Element>()

  function mount() {
    for (const demo of document.querySelectorAll(selector)) {
      if (bound.has(demo)) continue
      bound.add(demo)
      bind(demo)
    }
  }

  mount()
  document.addEventListener('astro:page-load', mount)
}
