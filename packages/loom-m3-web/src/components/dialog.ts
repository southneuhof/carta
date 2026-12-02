import type { DialogVariant } from '@southneuhof/loom-m3-core'
import { defineElement, enumAttr, optionalPart, reflectStr, slotPart } from '../internal/dom.js'
import type { Slots } from '../internal/dom.js'
import { LoomModal, LoomModalClose, LoomModalContent, LoomModalDescription, LoomModalSection, LoomModalTitle, LoomModalTrigger } from '../internal/modal.js'

const variants: readonly DialogVariant[] = ['basic', 'fullscreen']

export class LoomDialogElement extends LoomModal {}
export class LoomDialogTriggerElement extends LoomModalTrigger {}
export class LoomDialogCloseElement extends LoomModalClose {}
export class LoomDialogHeaderElement extends LoomModalSection {}
export class LoomDialogTitleElement extends LoomModalTitle {}
export class LoomDialogDescriptionElement extends LoomModalDescription {}
export class LoomDialogFooterElement extends LoomModalSection {}

export class LoomDialogContentElement extends LoomModalContent {
  static override observedAttributes = [...LoomModalContent.observedAttributes, 'variant']
  protected readonly kind = 'dialog'
  #body!: HTMLElement

  get variant() { return enumAttr(this, 'variant', variants, 'basic') }
  set variant(value: DialogVariant) { reflectStr(this, 'variant', value) }

  protected override render(slots: Slots) {
    super.render(slots)
    const doc = this.ownerDocument
    this.#body = slotPart(doc, 'div', 'dialog-body', [
      ...optionalPart(doc, 'div', 'dialog-icon', slots.named.get('icon')),
      ...slots.default,
    ], { 'data-loom-dialog-body': '' })
    this.sdk.append(this.#body)
  }

  protected override configure() {
    super.configure()
    const { variant, showClose } = this
    const basic = variant === 'basic'
    this.backdrop.dataset.variant = variant
    this.backdrop.classList.toggle('m3-scrim-motion', basic)
    this.sdk.dataset.variant = variant
    this.sdk.classList.toggle('m3-dialog-motion', basic)
    this.sdk.toggleAttribute('data-show-close', showClose)
    reflectStr(this.#body, 'data-slot', basic ? 'dialog-body' : undefined)
    if (showClose && !this.dismiss.parentNode) this.#body.append(this.dismiss)
    if (!showClose) this.dismiss.remove()
  }
}

export function defineDialogTrigger() { defineElement('loom-dialog-trigger', LoomDialogTriggerElement) }

export function defineDialogContent() { defineElement('loom-dialog-content', LoomDialogContentElement) }

export function defineDialogHeader() { defineElement('loom-dialog-header', LoomDialogHeaderElement) }

export function defineDialogTitle() { defineElement('loom-dialog-title', LoomDialogTitleElement) }

export function defineDialogDescription() { defineElement('loom-dialog-description', LoomDialogDescriptionElement) }

export function defineDialogFooter() { defineElement('loom-dialog-footer', LoomDialogFooterElement) }

export function defineDialogClose() { defineElement('loom-dialog-close', LoomDialogCloseElement) }

export function defineDialog() {
  defineElement('loom-dialog', LoomDialogElement)
  defineDialogTrigger()
  defineDialogContent()
  defineDialogHeader()
  defineDialogTitle()
  defineDialogDescription()
  defineDialogFooter()
  defineDialogClose()
}

declare global {
  interface HTMLElementTagNameMap {
    'loom-dialog': LoomDialogElement
    'loom-dialog-close': LoomDialogCloseElement
    'loom-dialog-content': LoomDialogContentElement
    'loom-dialog-description': LoomDialogDescriptionElement
    'loom-dialog-footer': LoomDialogFooterElement
    'loom-dialog-header': LoomDialogHeaderElement
    'loom-dialog-title': LoomDialogTitleElement
    'loom-dialog-trigger': LoomDialogTriggerElement
  }
}
