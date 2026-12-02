import '@ui-sdk/web/popover'
import { POPOVER_SIDE_OFFSET } from '@southneuhof/loom-m3-core/contracts'
import { boolAttr, defineElement, nextId, reflectBool, reflectStr } from '../internal/dom.js'
import { LoomMenuSurface } from '../internal/menu-surface.js'
import { LoomOverlayAction } from '../internal/overlay.js'
import { LoomOpenRoot, LoomSdkPart } from '../internal/sdk-part.js'

export class LoomPopoverElement extends LoomOpenRoot<'ui-popover'> {
  static override observedAttributes = [...LoomOpenRoot.observedAttributes, 'modal']
  protected readonly tag = 'ui-popover'

  get modal() { return boolAttr(this, 'modal') }
  set modal(value: boolean) { reflectBool(this, 'modal', value) }

  protected override configure() {
    super.configure()
    this.sdk.modal = this.modal
  }
}

export class LoomPopoverTriggerElement extends LoomOverlayAction<'ui-popover-trigger'> {
  protected readonly tag = 'ui-popover-trigger'
}

export class LoomPopoverAnchorElement extends LoomSdkPart<'div'> {
  protected readonly tag = 'div'

  protected override configure() {
    if (!this.sdk.id) this.sdk.id = nextId('loom-popover-anchor')
  }
}

export class LoomPopoverContentElement extends LoomMenuSurface<'ui-popover-content'> {
  protected readonly tag = 'ui-popover-content'
  protected readonly offset = POPOVER_SIDE_OFFSET
  protected override readonly defaultSide = 'bottom'
  protected override readonly defaultAlign = 'center'
  protected override readonly triggerSelector = 'ui-popover-trigger > :is(button, a, [role="button"])'

  protected override connectSurface(root: Element) {
    const anchor = root.querySelector<HTMLElement>('[data-slot="popover-anchor"]')
    if (!this.anchor && anchor) reflectStr(this.sdk, 'anchor', `#${anchor.id}`)
  }

  protected override widthTrigger(root: Element) {
    return this.anchorElement() ?? root.querySelector<HTMLElement>('[data-slot="popover-anchor"]') ?? super.widthTrigger(root)
  }
}

export class LoomPopoverCloseElement extends LoomOverlayAction<'ui-popover-close'> {
  protected readonly tag = 'ui-popover-close'
}

export function definePopoverTrigger() { defineElement('loom-popover-trigger', LoomPopoverTriggerElement) }
export function definePopoverAnchor() { defineElement('loom-popover-anchor', LoomPopoverAnchorElement) }
export function definePopoverContent() { defineElement('loom-popover-content', LoomPopoverContentElement) }
export function definePopoverClose() { defineElement('loom-popover-close', LoomPopoverCloseElement) }

export function definePopover() {
  defineElement('loom-popover', LoomPopoverElement)
  definePopoverTrigger()
  definePopoverAnchor()
  definePopoverContent()
  definePopoverClose()
}

declare global {
  interface HTMLElementTagNameMap {
    'loom-popover': LoomPopoverElement
    'loom-popover-anchor': LoomPopoverAnchorElement
    'loom-popover-close': LoomPopoverCloseElement
    'loom-popover-content': LoomPopoverContentElement
    'loom-popover-trigger': LoomPopoverTriggerElement
  }
}
