import type { Orientation } from '../types.js'

interface AccordionKeyboardOptions {
  orientation: Orientation
  dir?: 'ltr' | 'rtl'
  wrap?: boolean
}

const rootSelector = '[data-slot="accordion"]'
const triggerSelector = '[data-slot="accordion-trigger"]'
const disabledSelector = ':disabled, [data-disabled], [aria-disabled="true"]:not([aria-expanded="true"])'

export function handleAccordionKeydown(
  event: KeyboardEvent,
  root: Element,
  { orientation, dir, wrap = true }: AccordionKeyboardOptions,
) {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
  const view = root.ownerDocument.defaultView
  if (!view || !(event.target instanceof view.Element)) return
  const trigger = event.target.closest(triggerSelector)
  if (!(trigger instanceof view.HTMLElement) || trigger.closest(rootSelector) !== root) return

  const vertical = orientation === 'vertical'
  const rtl = !vertical && (dir ?? view.getComputedStyle(root).direction) === 'rtl'
  const next = vertical ? 'ArrowDown' : rtl ? 'ArrowLeft' : 'ArrowRight'
  const previous = vertical ? 'ArrowUp' : rtl ? 'ArrowRight' : 'ArrowLeft'
  const { key } = event
  if (key !== next && key !== previous && key !== 'Home' && key !== 'End') return

  const items = Array.from(root.querySelectorAll<HTMLElement>(triggerSelector))
    .filter(item => item.closest(rootSelector) === root && !item.matches(disabledSelector))
  const index = items.indexOf(trigger)
  if (index < 0) return

  const offset = key === next ? index + 1 : index - 1
  const target = key === 'Home' ? items[0] : key === 'End' ? items.at(-1) :
    items[wrap ? (offset + items.length) % items.length : offset]
  if (!target) return
  event.preventDefault()
  target.focus()
}
