const menuBoundary = [
  '.m3-menu-motion',
  '[role="menu"]',
  '[role="listbox"]:not([data-slot="select-viewport"], [data-slot="combobox-viewport"])',
  '[data-slot="menu-content"]',
  '[data-slot="menu-sub-content"]',
  '[data-slot="context-menu-content"]',
  '[data-slot="context-menu-sub-content"]',
  '[data-slot="select-content"]',
  '[data-slot="combobox-content"]',
  '[data-slot="popover-content"]',
  '[data-slot="split-button-menu"]',
].join(', ')

const itemMotion = new WeakMap<HTMLElement, Animation>()

export function animateMenuItems(event: TransitionEvent): void {
  const { currentTarget: menu, target, propertyName, pseudoElement } = event
  if (typeof HTMLElement === 'undefined' || !(menu instanceof HTMLElement) || target !== menu || pseudoElement || propertyName !== 'opacity') return

  const closing = menu.matches('[data-closed], [data-ending-style], [data-state="closed"]')
  const opening = menu.matches('[data-open], [data-state="open"]')
  if (!closing && !opening) return

  const opacity = menu.getAnimations().find(animation =>
    animation instanceof CSSTransition && animation.transitionProperty === 'opacity'
      && animation.effect instanceof KeyframeEffect && !animation.effect.pseudoElement,
  )
  if (!opacity?.effect) return
  const { activeDuration, localTime } = opacity.effect.getComputedTiming()
  const remaining = Number(activeDuration) - Number(localTime ?? 0)
  if (!(remaining > 0)) return

  const reverse = closing !== (menu.dataset.side === 'top')
  const items = Array.from(menu.querySelectorAll<HTMLElement>(
    '[role^="menuitem"], [role="option"], [data-slot="search-view-results"] > :is(ul, ol) > li',
  ))
    .filter(item => {
      if (!(item instanceof HTMLElement) || item.closest('[hidden]')) return false
      const owner = item.parentElement?.closest(menuBoundary)
      return !owner || owner === menu || !menu.contains(owner)
    })

  const starts = items.map(item => {
    const running = itemMotion.get(item)
    return running || closing ? Number(getComputedStyle(item).opacity) : 0
  })
  for (const item of items) itemMotion.get(item)?.cancel()
  const ends = items.map(item => closing ? 0 : Number(getComputedStyle(item).opacity))

  items.forEach((item, index) => {
    const position = (reverse ? items.length - 1 - index : index) / items.length
    const animation = item.animate([{ opacity: starts[index] }, { opacity: ends[index] }], {
      duration: remaining * 0.55,
      delay: remaining * 0.35 * position,
      fill: closing ? 'both' : 'backwards',
    })
    itemMotion.set(item, animation)
    if (!closing) animation.onfinish = () => {
      if (itemMotion.get(item) === animation) itemMotion.delete(item)
    }
  })
}
