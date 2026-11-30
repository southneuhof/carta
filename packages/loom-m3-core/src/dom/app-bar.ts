function scrollContainer(bar: HTMLElement, view: Window) {
  const { body, documentElement } = bar.ownerDocument
  for (let parent = bar.parentElement; parent && parent !== documentElement; parent = parent.parentElement) {
    const { overflowY } = view.getComputedStyle(parent)
    if (!/^(auto|scroll|hidden|overlay)$/.test(overflowY)) continue
    if (parent !== body || view.getComputedStyle(documentElement).overflowY !== 'visible') return parent
  }
  return view
}

export function bindAppBarScroll(bar: HTMLElement): () => void {
  const window = bar.ownerDocument.defaultView
  if (!window) return () => {}
  const view = window

  const source = scrollContainer(bar, view)
  const container = source instanceof HTMLElement ? source : null
  bar.setAttribute('data-scroll-bound', '')

  function sync() {
    const scrollTop = container?.scrollTop ?? view.scrollY
    const scrollportTop = container ? container.getBoundingClientRect().top + container.clientTop : 0
    const style = view.getComputedStyle(bar)
    const range = Number.parseFloat(style.getPropertyValue('--m3-app-bar-collapse-range')) || 0
    const stickyTop = scrollportTop + (Number.parseFloat(style.insetBlockStart) || 0) + range
    const offset = stickyTop - bar.getBoundingClientRect().top
    const shift = scrollTop > 0 ? Math.min(range, Math.max(0, offset)) : 0

    bar.toggleAttribute('data-scrolled', scrollTop > 0 && offset >= -1)
    bar.style.setProperty('--m3-app-bar-shift', `${shift}px`)
    bar.toggleAttribute('data-collapsed', range > 0 && shift >= range - 24)
  }

  const observer = new ResizeObserver(sync)
  observer.observe(bar)
  if (container) observer.observe(container)
  source.addEventListener('scroll', sync, { passive: true })
  view.addEventListener('resize', sync)
  sync()

  return () => {
    observer.disconnect()
    source.removeEventListener('scroll', sync)
    view.removeEventListener('resize', sync)
    bar.removeAttribute('data-scroll-bound')
    bar.removeAttribute('data-scrolled')
    bar.removeAttribute('data-collapsed')
    bar.style.removeProperty('--m3-app-bar-shift')
  }
}
