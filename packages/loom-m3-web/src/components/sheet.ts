import { resolveSheetDefaults } from '@southneuhof/loom-m3-core/contracts'
import type { SheetSide } from '@southneuhof/loom-m3-core'
import { boolAttr, defineElement, enumAttr, reflectStr, slotPart } from '../internal/dom.js'
import type { Slots } from '../internal/dom.js'
import { LoomModal, LoomModalClose, LoomModalContent, LoomModalDescription, LoomModalSection, LoomModalTitle, LoomModalTrigger } from '../internal/modal.js'
import { bindDismissGuard } from '../internal/overlay.js'

const sides: readonly SheetSide[] = ['right', 'bottom', 'left']

export class LoomSheetElement extends LoomModal {}
export class LoomSheetTriggerElement extends LoomModalTrigger {}
export class LoomSheetCloseElement extends LoomModalClose {}
export class LoomSheetHeaderElement extends LoomModalSection {}
export class LoomSheetTitleElement extends LoomModalTitle {}
export class LoomSheetDescriptionElement extends LoomModalDescription {}
export class LoomSheetFooterElement extends LoomModalSection {}

export class LoomSheetContentElement extends LoomModalContent {
  static override observedAttributes = [...LoomModalContent.observedAttributes, 'side', 'show-drag-handle']
  protected readonly kind = 'sheet'
  #astro = false
  #handle!: HTMLElement

  get side() { return enumAttr(this, 'side', sides, 'right') }
  set side(value: SheetSide) { reflectStr(this, 'side', value) }
  get showDragHandle() { return resolveSheetDefaults(this.side, boolAttr(this, 'show-drag-handle', true)).showDragHandle }
  set showDragHandle(value: boolean) { reflectStr(this, 'show-drag-handle', value ? '' : 'false') }
  protected override get defaultClose() { return resolveSheetDefaults(this.side).showCloseButton }

  protected override setup(slots: Slots) {
    this.#astro = this.parentElement?.localName === 'ui-dialog-content'
    if (!this.#astro) super.setup(slots)
  }

  protected override render(slots: Slots) {
    super.render(slots)
    this.backdrop.classList.add('m3-scrim-motion')
    this.#handle = slotPart(this.ownerDocument, 'div', 'sheet-handle', [], { 'aria-hidden': true })
    this.sdk.append(...slots.default)
  }

  protected override configure() {
    if (this.#astro) return
    super.configure()
    this.sdk.dataset.side = this.side
    if (this.showDragHandle && !this.#handle.parentNode) this.sdk.prepend(this.#handle)
    if (!this.showDragHandle) this.#handle.remove()
    if (this.showClose && !this.dismiss.parentNode) this.sdk.append(this.dismiss)
    if (!this.showClose) this.dismiss.remove()
  }

  protected override listen(signal: AbortSignal) {
    if (this.#astro) {
      bindDismissGuard(this.closest('ui-dialog'), signal, () => this.dataset.closeOutside !== 'false', () => this.dataset.closeEscape !== 'false')
    } else {
      super.listen(signal)
    }
  }
}

export function defineSheetTrigger() { defineElement('loom-sheet-trigger', LoomSheetTriggerElement) }

export function defineSheetContent() { defineElement('loom-sheet-content', LoomSheetContentElement) }

export function defineSheetHeader() { defineElement('loom-sheet-header', LoomSheetHeaderElement) }

export function defineSheetTitle() { defineElement('loom-sheet-title', LoomSheetTitleElement) }

export function defineSheetDescription() { defineElement('loom-sheet-description', LoomSheetDescriptionElement) }

export function defineSheetFooter() { defineElement('loom-sheet-footer', LoomSheetFooterElement) }

export function defineSheetClose() { defineElement('loom-sheet-close', LoomSheetCloseElement) }

export function defineSheet() {
  defineElement('loom-sheet', LoomSheetElement)
  defineSheetTrigger()
  defineSheetContent()
  defineSheetHeader()
  defineSheetTitle()
  defineSheetDescription()
  defineSheetFooter()
  defineSheetClose()
}

declare global {
  interface HTMLElementTagNameMap {
    'loom-sheet': LoomSheetElement
    'loom-sheet-close': LoomSheetCloseElement
    'loom-sheet-content': LoomSheetContentElement
    'loom-sheet-description': LoomSheetDescriptionElement
    'loom-sheet-footer': LoomSheetFooterElement
    'loom-sheet-header': LoomSheetHeaderElement
    'loom-sheet-title': LoomSheetTitleElement
    'loom-sheet-trigger': LoomSheetTriggerElement
  }
}
