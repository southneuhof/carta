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

export function setMenuItemMotionPositions(event: TransitionEvent): void {
  const { currentTarget: menu, target, propertyName, pseudoElement } = event
  if (typeof HTMLElement === 'undefined' || !(menu instanceof HTMLElement) || target !== menu || pseudoElement || propertyName !== 'opacity') return

  const closing = menu.matches('[data-closed], [data-ending-style], [data-state="closed"]')
  const opening = menu.matches('[data-open], [data-state="open"]')
  if (!closing && !opening) return

  const reverse = closing !== (menu.dataset.side === 'top')
  const items = Array.from(menu.querySelectorAll<HTMLElement>('[role^="menuitem"], [role="option"]'))
    .filter(item => {
      if (!(item instanceof HTMLElement) || item.closest('[hidden]')) return false
      const owner = item.parentElement?.closest(menuBoundary)
      return !owner || owner === menu || !menu.contains(owner)
    })

  items.forEach((item, index) => {
    const position = reverse ? items.length - 1 - index : index
    item.style.setProperty('--m3-menu-item-position', String(position / items.length))
  })
}
