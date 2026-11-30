export function syncTriggerWidth(trigger: HTMLElement | null, target: HTMLElement | null): () => void {
  if (!trigger || !target) return () => {}

  const property = '--m3-trigger-width'
  const previous = target.style.getPropertyValue(property)
  const priority = target.style.getPropertyPriority(property)
  let width = ''

  const update = () => {
    width = `${trigger.getBoundingClientRect().width}px`
    target.style.setProperty(property, width)
  }

  update()
  const Observer = trigger.ownerDocument.defaultView?.ResizeObserver ?? globalThis.ResizeObserver
  const observer = typeof Observer === 'function' ? new Observer(update) : undefined
  observer?.observe(trigger, { box: 'border-box' })

  let active = true
  return () => {
    if (!active) return
    active = false
    observer?.disconnect()
    if (target.style.getPropertyValue(property) === width) {
      target.style.setProperty(property, previous, priority)
    }
  }
}
