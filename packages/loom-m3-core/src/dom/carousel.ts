export function bindCarouselNavigation(root: HTMLElement): () => void {
  const viewport = root.querySelector<HTMLElement>(':scope > [data-slot="carousel-track"]')
  const window = root.ownerDocument.defaultView
  if (!viewport || !window) return () => {}
  const track = viewport
  const view = window

  const previous = root.querySelector<HTMLElement>(':scope > [data-slot="carousel-controls"] > [data-carousel-prev]')
  const next = root.querySelector<HTMLElement>(':scope > [data-slot="carousel-controls"] > [data-carousel-next]')

  function dimensions() {
    const rtl = view.getComputedStyle(track).direction === 'rtl'
    const direction = rtl ? -1 : 1
    const end = Math.max(0, track.scrollWidth - track.clientWidth)
    const position = Math.min(end, Math.max(0, direction * track.scrollLeft))
    return { direction, end, position }
  }

  function sync() {
    const { position, end } = dimensions()
    previous?.setAttribute('aria-disabled', String(position <= 1))
    next?.setAttribute('aria-disabled', String(end - position <= 1))
  }

  function move(step: 'previous' | 'next' | 'start' | 'end', behavior: ScrollBehavior) {
    const { direction, end, position } = dimensions()
    let target = step === 'previous' || step === 'start' ? 0 : end

    if (step === 'previous' || step === 'next') {
      const { left, right } = track.getBoundingClientRect()
      const start = left + track.clientLeft
      const finish = start + track.clientWidth
      const center = root.dataset.layout === 'center-aligned-hero'
      const anchor = center ? (left + right) / 2 : direction === 1 ? start : finish

      for (const item of track.querySelectorAll<HTMLElement>(':scope > [data-slot="carousel-item"]')) {
        const bounds = item.getBoundingClientRect()
        const edge = center ? (bounds.left + bounds.right) / 2 : direction === 1 ? bounds.left : bounds.right
        const snap = Math.max(0, Math.min(end, position + direction * (edge - anchor)))
        if (step === 'next' && snap > position + 1) target = Math.min(target, snap)
        if (step === 'previous' && snap < position - 1) target = Math.max(target, snap)
      }
    }

    if (Math.abs(target - position) > 1) track.scrollTo({ left: target * direction, behavior })
  }

  function onKeydown(event: KeyboardEvent) {
    if (event.target !== track || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    const rtl = dimensions().direction === -1
    const step = event.key === 'Home' ? 'start'
      : event.key === 'End' ? 'end'
      : event.key === 'ArrowLeft' ? rtl ? 'next' : 'previous'
      : event.key === 'ArrowRight' ? rtl ? 'previous' : 'next'
      : undefined
    if (!step) return

    event.preventDefault()
    move(step, 'instant')
  }

  const onPrevious = () => move('previous', 'auto')
  const onNext = () => move('next', 'auto')
  const resize = new ResizeObserver(sync)
  const items = new Set<Element>()
  function observeItems() {
    for (const item of items) {
      if (item.parentElement === track) continue
      resize.unobserve(item)
      items.delete(item)
    }
    for (const item of track.children) {
      if (items.has(item)) continue
      resize.observe(item)
      items.add(item)
    }
    sync()
  }

  const mutation = new MutationObserver(observeItems)
  mutation.observe(track, { childList: true })
  resize.observe(track)
  observeItems()
  track.addEventListener('scroll', sync, { passive: true })
  track.addEventListener('keydown', onKeydown)
  previous?.addEventListener('click', onPrevious)
  next?.addEventListener('click', onNext)
  root.setAttribute('data-enhanced', '')

  return () => {
    mutation.disconnect()
    resize.disconnect()
    track.removeEventListener('scroll', sync)
    track.removeEventListener('keydown', onKeydown)
    previous?.removeEventListener('click', onPrevious)
    next?.removeEventListener('click', onNext)
    previous?.removeAttribute('aria-disabled')
    next?.removeAttribute('aria-disabled')
    root.removeAttribute('data-enhanced')
  }
}
