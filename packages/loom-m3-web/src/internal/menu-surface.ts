import { resolveMenuSurface } from '@southneuhof/loom-m3-core/contracts'
import type { MenuLayout } from '@southneuhof/loom-m3-core'
import { animateMenuItems } from '@southneuhof/loom-m3-core/dom/menu-motion'
import { boolAttr, enumAttr, reflectBool, reflectStr, slotPart } from './dom.js'
import type { Slots } from './dom.js'
import { LoomFloatingPart } from './overlay.js'
import { sdkPart } from './sdk-part.js'

const layouts: readonly MenuLayout[] = ['standard', 'grouped']

type Surface = 'ui-menu-content' | 'ui-menu-sub-content' | 'ui-select-content' | 'ui-combobox-content' | 'ui-popover-content'

export abstract class LoomMenuSurface<K extends Surface> extends LoomFloatingPart<K> {
  static override observedAttributes = [...LoomFloatingPart.observedAttributes, 'layout', 'vibrant', 'match-width']
  protected readonly widthMode: 'exact' | 'expand' = 'expand'
  protected readonly viewportSlot?: string
  protected readonly triggerSelector?: string

  get layout() { return enumAttr(this, 'layout', layouts, 'standard') }
  set layout(value: MenuLayout) { reflectStr(this, 'layout', value) }
  get vibrant() { return boolAttr(this, 'vibrant') }
  set vibrant(value: boolean) { reflectBool(this, 'vibrant', value) }
  get matchWidth() { return boolAttr(this, 'match-width') }
  set matchWidth(value: boolean) { reflectBool(this, 'match-width', value) }

  protected override render(slots: Slots) {
    this.sdk.hidden = true
    this.sdk.dataset.menuShadow = ''
    if (this.tag !== 'ui-popover-content') this.sdk.classList.add('m3-menu-motion')
    const doc = this.ownerDocument
    const viewport = slotPart(doc, 'div', this.viewportSlot ?? '', this.viewportNodes(slots), { 'data-menu-surface': '' })
    this.sdk.append(slotPart(doc, 'div', '', [viewport], { 'data-menu-reveal': '' }))
  }

  protected viewportNodes(slots: Slots) {
    return this.tag === 'ui-combobox-content'
      ? [sdkPart(this.ownerDocument, 'ui-combobox-list', 'combobox-viewport', slots.default)] : slots.default
  }

  protected override configure() {
    super.configure()
    this.sdk.dataset.surface = resolveMenuSurface(this.layout, this.vibrant)
    reflectStr(this.sdk, 'data-match-width', this.matchWidth ? this.widthMode : undefined)
  }

  protected anchorElement() {
    const anchor = this.anchor
    if (anchor instanceof Element) return anchor
    if (!anchor) return null
    const root = this.getRootNode()
    if (!(root instanceof Document || root instanceof ShadowRoot)) return null
    try {
      return root.querySelector(anchor)
    } catch {
      return null
    }
  }

  protected widthTrigger(root: Element) {
    return this.anchorElement() ?? (this.triggerSelector ? root.querySelector<HTMLElement>(this.triggerSelector) : null)
  }

  protected override listen(signal: AbortSignal) {
    this.sdk.addEventListener('transitionrun', event => {
      if (event instanceof TransitionEvent) animateMenuItems(event)
    }, { signal })
    queueMicrotask(() => {
      if (signal.aborted) return
      const root = this.closest('ui-menu, ui-menu-sub, ui-popover, ui-select, ui-combobox')
      if (!root) return
      this.connectSurface(root)
      const trigger = this.matchWidth || this.widthMode === 'exact' ? this.widthTrigger(root) : null
      if (trigger) observeTriggerWidth(trigger, this.sdk, signal)
    })
  }

  protected connectSurface(_root: Element) {}
}


function observeTriggerWidth(trigger: Element, surface: HTMLElement, signal: AbortSignal) {
  const win = surface.ownerDocument.defaultView
  if (!win) return
  let frame: number | undefined
  const update = () => {
    surface.style.setProperty('--m3-trigger-width', `${trigger.getBoundingClientRect().width}px`)
  }
  update()
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(() => {
    if (frame !== undefined) win.cancelAnimationFrame(frame)
    frame = win.requestAnimationFrame(update)
  }) : undefined
  observer?.observe(trigger, { box: 'border-box' })
  signal.addEventListener('abort', () => {
    if (frame !== undefined) win.cancelAnimationFrame(frame)
    observer?.disconnect()
    surface.style.removeProperty('--m3-trigger-width')
  }, { once: true })
}
