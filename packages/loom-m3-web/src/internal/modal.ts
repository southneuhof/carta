import '@ui-sdk/web/dialog'
import { close } from '@southneuhof/loom-m3-core/icons'
import { boolAttr, createIcon, ensureRipple, LoomElement, reflectBool, reflectStr } from './dom.js'
import type { Slots } from './dom.js'
import { bindDismissGuard, dismissButton, LoomOverlayAction } from './overlay.js'
import { forward, LoomOpenRoot, LoomSdkPart, sdkPart } from './sdk-part.js'

export abstract class LoomModal extends LoomOpenRoot<'ui-dialog'> {
  static override observedAttributes = [...LoomOpenRoot.observedAttributes, 'modal']
  protected readonly tag = 'ui-dialog'

  get modal() { return boolAttr(this, 'modal', true) }
  set modal(value: boolean) { reflectBool(this, 'modal', value, true) }

  protected override configure() {
    super.configure()
    this.sdk.modal = this.modal
    this.sdk.closeOnOutsidePress = true
  }
}

export abstract class LoomModalContent extends LoomSdkPart<'ui-dialog-content'> {
  static override observedAttributes = ['show-close', 'close-on-outside-click', 'close-on-escape', 'initial-focus', 'final-focus', 'aria-label']
  protected readonly tag = 'ui-dialog-content'
  protected abstract readonly kind: 'dialog' | 'sheet'
  protected backdrop!: HTMLElement
  protected dismiss!: HTMLElement

  get showClose() { return boolAttr(this, 'show-close', this.defaultClose) }
  set showClose(value: boolean) { reflectStr(this, 'show-close', value ? '' : 'false') }
  protected get defaultClose() { return false }
  get closeOnOutsideClick() { return boolAttr(this, 'close-on-outside-click', true) }
  set closeOnOutsideClick(value: boolean) { reflectBool(this, 'close-on-outside-click', value, true) }
  get closeOnEscape() { return boolAttr(this, 'close-on-escape', true) }
  set closeOnEscape(value: boolean) { reflectBool(this, 'close-on-escape', value, true) }
  get initialFocus() { return this.getAttribute('initial-focus') ?? undefined }
  set initialFocus(value: string | undefined) { reflectStr(this, 'initial-focus', value) }
  get finalFocus() { return this.getAttribute('final-focus') ?? undefined }
  set finalFocus(value: string | undefined) { reflectStr(this, 'final-focus', value) }

  protected override render(slots: Slots) {
    const doc = this.ownerDocument
    this.backdrop = sdkPart(doc, 'ui-dialog-backdrop', `${this.kind}-overlay`)
    this.backdrop.hidden = true
    this.sdk.hidden = true
    this.dismiss = dismissButton(doc, this.kind, slots.named.get('close-icon') ?? [createIcon(close, { width: 24, height: 24 }, doc)])
    ensureRipple(doc)
  }

  protected override mount() { this.replaceChildren(this.backdrop, this.sdk) }

  protected override configure() {
    forward(this, this.sdk, ['initial-focus', 'final-focus', 'aria-label'])
  }

  protected override listen(signal: AbortSignal) {
    bindDismissGuard(this.closest('ui-dialog'), signal, () => this.closeOnOutsideClick, () => this.closeOnEscape, true)
  }
}

export class LoomModalTrigger extends LoomOverlayAction<'ui-dialog-trigger'> {
  protected readonly tag = 'ui-dialog-trigger'
}

export class LoomModalClose extends LoomOverlayAction<'ui-dialog-close'> {
  protected readonly tag = 'ui-dialog-close'

  protected override buttonContent(slots: Slots) {
    return slots.default.some(node => node instanceof Element || node.textContent?.trim())
      ? slots.default : [createIcon(close, { width: 24, height: 24 }, this.ownerDocument)]
  }

  protected override prepareControl(control: HTMLElement) {
    super.prepareControl(control)
    if (control.dataset.slot === this.slotName) control.dataset.m3Action = this.slotName
    if (!control.hasAttribute('aria-label') && !control.textContent?.trim()) control.setAttribute('aria-label', 'Close')
    ensureRipple(this.ownerDocument)
  }
}

export class LoomModalTitle extends LoomSdkPart<'ui-dialog-title'> {
  protected readonly tag = 'ui-dialog-title'
}

export class LoomModalDescription extends LoomSdkPart<'ui-dialog-description'> {
  protected readonly tag = 'ui-dialog-description'
}

export class LoomModalSection extends LoomElement {
  protected setup(_slots: Slots) { this.dataset.slot = this.localName.slice(5) }
  protected sync() {}
}
