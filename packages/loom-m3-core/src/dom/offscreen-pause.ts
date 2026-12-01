interface OffscreenObserver {
  observer: IntersectionObserver
  elements: Map<Element, number>
}

const observers = new WeakMap<Document, OffscreenObserver>()

export function bindOffscreenPause(element: Element): () => void {
  const { ownerDocument } = element
  const Observer = ownerDocument.defaultView?.IntersectionObserver
  if (!Observer) return () => {}

  let shared = observers.get(ownerDocument)
  if (!shared) {
    const elements = new Map<Element, number>()
    const observer = new Observer(entries => {
      for (const { target, isIntersecting } of entries) {
        if (elements.has(target)) target.toggleAttribute('data-offscreen', !isIntersecting)
      }
    })
    shared = { observer, elements }
    observers.set(ownerDocument, shared)
  }

  const { observer, elements } = shared
  const count = elements.get(element) ?? 0
  elements.set(element, count + 1)
  if (!count) observer.observe(element)
  let active = true
  return () => {
    if (!active) return
    active = false
    const remaining = (elements.get(element) ?? 1) - 1
    if (remaining) {
      elements.set(element, remaining)
    } else {
      elements.delete(element)
      observer.unobserve(element)
      element.removeAttribute('data-offscreen')
    }
  }
}
