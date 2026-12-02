import '@ui-sdk/web/tooltip'
import { TOOLTIP_SIDE_OFFSET } from '@southneuhof/loom-m3-core/contracts'
import type { TooltipVariant } from '@southneuhof/loom-m3-core'
import { boolAttr, defineElement, enumAttr, numAttr, optionalPart, reflectBool, reflectStr, slotPart } from '../internal/dom.js'
import type { Slots } from '../internal/dom.js'
import { LoomFloatingPart, LoomOverlayAction } from '../internal/overlay.js'
import { LoomOpenRoot } from '../internal/sdk-part.js'

const TOOLTIP_POINTER_GRACE = 100
const variants: readonly TooltipVariant[] = ['plain', 'rich']

const HTMLElementBase = typeof HTMLElement === 'undefined' ? class {} as typeof HTMLElement : HTMLElement

export class LoomTooltipProviderElement extends HTMLElementBase {
  #opened = new Set<LoomTooltipElement>()
  #closedAt = -Infinity

  get delayDuration() { return numAttr(this, 'delay-duration') ?? 700 }
  set delayDuration(value: number) { reflectStr(this, 'delay-duration', value) }
  get skipDelayDuration() { return numAttr(this, 'skip-delay-duration') ?? 300 }
  set skipDelayDuration(value: number) { reflectStr(this, 'skip-delay-duration', value) }
  get disabled() { return boolAttr(this, 'disabled') }
  set disabled(value: boolean) { reflectBool(this, 'disabled', value) }

  get skipDelay() {
    return this.skipDelayDuration > 0 && (this.#opened.size > 0 || Date.now() - this.#closedAt < this.skipDelayDuration)
  }

  setOpen(tooltip: LoomTooltipElement, open: boolean) {
    if (open) this.#opened.add(tooltip)
    else if (this.#opened.delete(tooltip)) this.#closedAt = Date.now()
  }
}

export class LoomTooltipElement extends LoomOpenRoot<'ui-tooltip'> {
  static override observedAttributes = [...LoomOpenRoot.observedAttributes, 'delay-duration', 'disabled']
  protected readonly tag = 'ui-tooltip'
  #provider?: LoomTooltipProviderElement

  get delayDuration() { return numAttr(this, 'delay-duration') ?? this.#provider?.delayDuration ?? 700 }
  set delayDuration(value: number) { reflectStr(this, 'delay-duration', value) }
  get disabled() { return boolAttr(this, 'disabled', this.#provider?.disabled ?? false) }
  set disabled(value: boolean) { reflectStr(this, 'disabled', value ? '' : 'false') }

  protected override configure() {
    super.configure()
    const provider = this.closest('loom-tooltip-provider')
    this.#provider = provider instanceof LoomTooltipProviderElement ? provider : undefined
    this.sdk.delay = 0
    this.sdk.disabled = this.disabled
    this.sdk.type = 'description'
  }

  protected override listen(signal: AbortSignal) {
    super.listen(signal)
    const provider = this.#provider
    const win = this.ownerDocument.defaultView
    if (!win) return
    let timer: number | undefined
    let closing: number | undefined
    let delayedHover = false
    const clear = () => {
      win.clearTimeout(timer)
      timer = undefined
    }
    provider?.setOpen(this, this.open)
    if (provider) {
      const observer = new MutationObserver(() => {
        this.sdk.disabled = this.disabled
        if (this.disabled) {
          clear()
          if (this.open) this.sdk.api.setOpen(false)
        }
      })
      observer.observe(provider, { attributeFilter: ['disabled'] })
      signal.addEventListener('abort', () => observer.disconnect(), { once: true })
    }
    this.sdk.addEventListener('openchange', event => {
      clear()
      const { reason, value } = event.detail
      if (!value) delayedHover = false
      if (value && this.disabled) {
        event.preventDefault()
        return
      }
      if (value && reason === 'trigger-hover' && !provider?.skipDelay && this.delayDuration > 0) {
        event.preventDefault()
        timer = win.setTimeout(() => {
          if (!this.disabled) delayedHover = this.sdk.api.setOpen(true, { event: event.detail.event })
        }, this.delayDuration)
      }
    }, { signal })
    this.addEventListener('openchange', event => {
      if (event.target === this) provider?.setOpen(this, this.open)
    }, { signal })
    const region = (target: EventTarget | null) => target instanceof Element ? target.closest('loom-tooltip-trigger, loom-tooltip-content') : null
    this.addEventListener('pointerover', event => {
      if (region(event.target)) win.clearTimeout(closing)
    }, { signal })
    this.addEventListener('pointerout', event => {
      const from = region(event.target)
      const to = region(event.relatedTarget)
      if (!from || from === to) return
      clear()
      if (delayedHover && !to) {
        closing = win.setTimeout(() => {
          if (!this.sdk.querySelector('ui-tooltip-content')?.contains(this.ownerDocument.activeElement)) {
            this.sdk.api.setOpen(false, { reason: 'trigger-hover', event })
          }
        }, TOOLTIP_POINTER_GRACE)
      }
    }, { signal })
    this.addEventListener('pointerdown', clear, { signal })
    signal.addEventListener('abort', () => {
      clear()
      win.clearTimeout(closing)
    }, { once: true })
  }

  override disconnectedCallback() {
    this.#provider?.setOpen(this, false)
    super.disconnectedCallback()
  }
}

export class LoomTooltipTriggerElement extends LoomOverlayAction<'ui-tooltip-trigger'> {
  protected readonly tag = 'ui-tooltip-trigger'
}

export class LoomTooltipContentElement extends LoomFloatingPart<'ui-tooltip-content'> {
  static override observedAttributes = [...LoomFloatingPart.observedAttributes, 'variant']
  protected readonly tag = 'ui-tooltip-content'
  protected readonly offset = TOOLTIP_SIDE_OFFSET
  protected override readonly defaultSide = 'top'
  #title?: HTMLElement
  #actions?: HTMLElement

  get variant() { return enumAttr(this, 'variant', variants, 'plain') }
  set variant(value: TooltipVariant) { reflectStr(this, 'variant', value) }

  protected override render(slots: Slots) {
    const doc = this.ownerDocument
    this.sdk.hidden = true
    this.#title = optionalPart(doc, 'div', 'tooltip-title', slots.named.get('title'))[0]
    this.#actions = optionalPart(doc, 'div', 'tooltip-actions', slots.named.get('actions'))[0]
    this.sdk.append(slotPart(doc, 'div', 'tooltip-body', slots.default))
  }

  protected override configure() {
    super.configure()
    const rich = this.variant === 'rich'
    this.sdk.dataset.variant = this.variant
    if (this.#title) {
      if (rich && !this.#title.parentNode) this.sdk.prepend(this.#title)
      if (!rich) this.#title.remove()
    }
    if (this.#actions) {
      if (rich && !this.#actions.parentNode) this.sdk.append(this.#actions)
      if (!rich) this.#actions.remove()
    }
  }
}

export function defineTooltipProvider() { defineElement('loom-tooltip-provider', LoomTooltipProviderElement) }
export function defineTooltipTrigger() { defineElement('loom-tooltip-trigger', LoomTooltipTriggerElement) }
export function defineTooltipContent() { defineElement('loom-tooltip-content', LoomTooltipContentElement) }

export function defineTooltip() {
  defineTooltipProvider()
  defineElement('loom-tooltip', LoomTooltipElement)
  defineTooltipTrigger()
  defineTooltipContent()
}

declare global {
  interface HTMLElementTagNameMap {
    'loom-tooltip': LoomTooltipElement
    'loom-tooltip-content': LoomTooltipContentElement
    'loom-tooltip-provider': LoomTooltipProviderElement
    'loom-tooltip-trigger': LoomTooltipTriggerElement
  }
}
