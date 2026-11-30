export const DEFAULT_ALLOWED_OUTSIDE_SELECTORS: readonly string[] = [
  '.tox',
  '.tox-tinymce-aux',
  '[data-mce-bogus]',
  '[data-slot="menu-content"]',
  '[data-slot="menu-sub-content"]',
  '[data-slot="context-menu-content"]',
  '[data-slot="context-menu-sub-content"]',
  '[data-slot="popover-content"]',
  '[data-slot="select-content"]',
  '[data-slot="combobox-content"]',
  '[data-slot="dialog-content"]',
  '.dp__menu',
  '.dp__overlay',
]

export function isAllowedOutsideTarget(
  target: EventTarget | null,
  selectors: readonly string[] = DEFAULT_ALLOWED_OUTSIDE_SELECTORS,
): boolean {
  if (!target || !('nodeType' in target)) return false
  const element = 'closest' in target ? target : 'parentElement' in target ? target.parentElement : null
  if (!element || typeof element !== 'object' || !('closest' in element) || typeof element.closest !== 'function') return false
  for (const selector of selectors) {
    if (element.closest(selector)) return true
  }
  return false
}

export function guardOutsidePress(
  details: { open?: boolean; reason?: string; originalEvent?: Event; cancel?: () => void },
  selectors: readonly string[] = DEFAULT_ALLOWED_OUTSIDE_SELECTORS,
): boolean {
  const event = details.originalEvent
  if (details.open === true || details.reason !== 'outside-press' || !event) return false
  const allowed = event.composedPath().some(target => isAllowedOutsideTarget(target, selectors))
    || isAllowedOutsideTarget(event.target, selectors)
  if (allowed) details.cancel?.()
  return allowed
}
