export type MenuLayout = 'standard' | 'grouped'

export const menuStack = 'flex flex-col gap-0.5'
export const menuVibrant = 'bg-tertiary-container text-on-tertiary-container'

export function menuSurface(vibrant = false) {
  return vibrant ? menuVibrant : 'bg-surface-container-low text-on-surface'
}

export function menuContainer(layout: MenuLayout = 'standard') {
  return [
    'group/menu z-50 min-w-44 max-w-70 outline-none m3-menu-motion',
    menuStack,
    layout === 'grouped' ? 'bg-transparent p-0' : 'rounded-m3-lg p-1 shadow-elevation-2',
  ]
}

export function menuContent(layout: MenuLayout, vibrant: boolean) {
  return [...menuContainer(layout), layout === 'standard' && menuSurface(vibrant)]
}

const menuContentSlots = [
  '[data-slot="menu-content"]',
  '[data-slot="menu-sub-content"]',
  '[data-slot="context-menu-content"]',
  '[data-slot="context-menu-sub-content"]',
  '[data-slot="select-content"]',
  '[data-slot="combobox-content"]',
  '[data-slot="popover-content"]',
].join(', ')

export function setMenuItemMotionPositions(event: AnimationEvent) {
  const { currentTarget: menu, target, animationName } = event
  if (!(menu instanceof HTMLElement)) return

  const closing = animationName === 'm3-menu-collapse'
  if (target === menu) {
    if (!closing && animationName !== 'm3-menu-expand') return
  } else if (
    animationName !== 'm3-overlay-fade-in'
    || menu.dataset.state !== 'open'
    || !(target instanceof HTMLElement)
    || !target.matches('[role="option"]')
    || target.closest(menuContentSlots) !== menu
    || target.style.getPropertyValue('--m3-menu-item-position')
  ) return

  const opensUp = menu.dataset.side === 'top'
  const reverse = closing ? !opensUp : opensUp
  const items = Array.from(menu.querySelectorAll('[role^="menuitem"], [role="option"]'))
    .filter(item => item instanceof HTMLElement)
    .filter(item => item.closest(menuContentSlots) === menu)
  if (items.length === 0) return

  items.forEach((item, index) => {
    const position = reverse ? items.length - 1 - index : index
    item.style.setProperty('--m3-menu-item-position', String(position / items.length))
  })
}

export function menuSurfaceName(layout: MenuLayout, vibrant: boolean) {
  if (!vibrant) return layout
  return layout === 'grouped' ? 'grouped-vibrant' : 'vibrant'
}

export const menuGroup = [
  menuStack,
  'group-data-[surface^=grouped]/menu:rounded-m3-sm group-data-[surface^=grouped]/menu:first:rounded-t-m3-lg group-data-[surface^=grouped]/menu:last:rounded-b-m3-lg',
  'group-data-[surface^=grouped]/menu:p-1 group-data-[surface^=grouped]/menu:shadow-elevation-2',
  'group-data-[surface=grouped]/menu:bg-surface-container-low group-data-[surface=grouped]/menu:text-on-surface',
  'group-data-[surface=grouped-vibrant]/menu:bg-tertiary-container group-data-[surface=grouped-vibrant]/menu:text-on-tertiary-container',
]

export const menuViewport = [
  menuStack,
  'group-data-[surface^=grouped]/menu:-m-2.5 group-data-[surface^=grouped]/menu:p-2.5',
]

export const menuItem = [
  'flex min-h-11 cursor-pointer select-none items-center gap-3 px-4 py-2 m3-body-large outline-none',
  'rounded-m3-xs not-data-[state=checked]:first:rounded-t-m3-md not-data-[state=checked]:last:rounded-b-m3-md data-[state=checked]:rounded-m3-md',
  'data-[state=checked]:bg-tertiary-container data-[state=checked]:text-on-tertiary-container',
  'group-data-[surface$=vibrant]/menu:data-[state=checked]:bg-tertiary group-data-[surface$=vibrant]/menu:data-[state=checked]:text-on-tertiary',
  'm3-state-layer',
  'data-[disabled]:pointer-events-none data-[disabled]:opacity-38',
  '[transition:border-radius_var(--md-sys-motion-spring-fast-spatial-duration)_var(--md-sys-motion-spring-fast-spatial),background-color_var(--md-sys-motion-spring-fast-effects-duration)_var(--md-sys-motion-spring-fast-effects),color_var(--md-sys-motion-spring-fast-effects-duration)_var(--md-sys-motion-spring-fast-effects)]',
  '[--m3-menu-icon:var(--md-sys-color-on-surface-variant)] data-[state=checked]:[--m3-menu-icon:var(--md-sys-color-on-tertiary-container)]',
  'group-data-[surface$=vibrant]/menu:[--m3-menu-icon:var(--md-sys-color-on-tertiary-container)] group-data-[surface$=vibrant]/menu:data-[state=checked]:[--m3-menu-icon:var(--md-sys-color-on-tertiary)]',
  'group-data-[surface$=vibrant]/menu:not-data-[state=checked]:hover:[--m3-menu-icon:var(--md-sys-color-tertiary)] group-data-[surface$=vibrant]/menu:not-data-[state=checked]:data-[highlighted]:[--m3-menu-icon:var(--md-sys-color-tertiary)] group-data-[surface$=vibrant]/menu:not-data-[state=checked]:focus-visible:[--m3-menu-icon:var(--md-sys-color-tertiary)]',
  '[&>svg]:size-5 [&>svg]:shrink-0 [&>svg]:text-(color:--m3-menu-icon)',
]

export const menuIcon = 'inline-flex shrink-0 text-(color:--m3-menu-icon) [&>svg]:size-5'
export const menuLabel = 'flex min-h-8 items-center ps-3 pe-1 m3-label-large text-on-surface-variant group-data-[surface$=vibrant]/menu:text-on-tertiary-container'
export const menuSeparator = 'mx-3 my-0.5 h-px bg-outline-variant group-data-[surface$=vibrant]/menu:bg-on-tertiary-container/20'
