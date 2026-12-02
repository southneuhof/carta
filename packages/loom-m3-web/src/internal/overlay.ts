import type { Alignment, Side } from '@southneuhof/loom-m3-core'
import { guardOutsidePress } from '@southneuhof/loom-m3-core/dom/outside-guard'
import { boolAttr, enumAttr, nextId, numAttr, reflectBool, reflectStr, setAttributes, slotPart } from './dom.js'
import type { Slots } from './dom.js'
import { forward, LoomSdkPart, sdkPart } from './sdk-part.js'

const sides: readonly Side[] = ['top', 'right', 'bottom', 'left']
const alignments: readonly Alignment[] = ['start', 'center', 'end']
const focusAttributes = ['aria-label', 'aria-labelledby', 'aria-describedby', 'tabindex']
const nativeAction = 'button, a[href], [role="button"]'
const loomAction = 'loom-button, loom-icon-button, loom-fab'

type ActionTag = 'ui-dialog-trigger' | 'ui-dialog-close' | 'ui-popover-trigger' | 'ui-popover-close' |
  'ui-menu-trigger' | 'ui-tooltip-trigger' | 'ui-tabs-tab' | 'ui-accordion-trigger' |
  'ui-combobox-clear' | 'ui-combobox-trigger' | 'ui-select-trigger'

export abstract class LoomOverlayAction<K extends ActionTag> extends LoomSdkPart<K> {
  static override observedAttributes = ['disabled', ...focusAttributes]
  protected control?: HTMLElement
  #action?: Element
  #initialDisabled = false
  #disabledByPart = false
  #authored = new Map<string, { original: string | null; written: string }>()

  get disabled() { return boolAttr(this, 'disabled') }
  set disabled(value: boolean) { reflectBool(this, 'disabled', value) }

  override focus(options?: FocusOptions) { this.control?.focus(options) }
  override click() { this.control?.click() }

  protected buttonContent(slots: Slots) { return slots.default }

  protected override render(slots: Slots) {
    this.sdk.removeAttribute('data-slot')
    this.sdk.removeAttribute('data-loom-slot')
    const nodes = this.buttonContent(slots)
    const meaningful = nodes.filter(node => node instanceof Element || node.textContent?.trim())
    const child = meaningful.length === 1 ? meaningful[0] : undefined
    if (child instanceof Element && child.matches(loomAction)) {
      this.#action = child
      return
    }
    if (child instanceof HTMLElement && child.matches(nativeAction)) {
      this.control = child
      this.#initialDisabled = child.matches(':disabled')
    } else {
      this.control = slotPart(this.ownerDocument, 'button', this.slotName, nodes)
    }
    this.prepareControl(this.control)
    this.sdk.append(this.control)
  }

  protected override mount() {
    if (!this.#action) {
      super.mount()
      return
    }

    queueMicrotask(() => {
      const control = this.#action?.querySelector<HTMLElement>('[data-loom-control]')
      if (!control?.parentNode) return
      this.control = control
      this.prepareControl(control)
      this.configure()
      const parent = control.parentNode
      const next = control.nextSibling
      this.sdk.append(control)
      parent.insertBefore(this.sdk, next)
    })
  }

  protected prepareControl(control: HTMLElement) {
    if (control instanceof HTMLButtonElement && !control.hasAttribute('type')) control.type = 'button'
    if (!control.hasAttribute('data-slot')) control.dataset.slot = this.slotName
    control.dataset.loomSlot = control.dataset.slot
  }

  protected override configure() {
    const control = this.control
    if (!control) return
    for (const name of focusAttributes) {
      const value = this.getAttribute(name)
      const authored = this.#authored.get(name)
      if (value !== null) {
        this.#authored.set(name, { original: authored ? authored.original : control.getAttribute(name), written: value })
        reflectStr(control, name, value)
      } else if (authored) {
        if (control.getAttribute(name) === authored.written) reflectStr(control, name, authored.original)
        this.#authored.delete(name)
      }
    }
    const disabled = this.disabled || this.#initialDisabled || boolAttr(this.#action ?? this, 'disabled')
    if (control instanceof HTMLButtonElement && (disabled || this.#disabledByPart)) control.disabled = disabled
    this.#disabledByPart = disabled
    this.sdk.toggleAttribute('disabled', disabled)
  }

  protected override listen(signal: AbortSignal) {
    if (!this.#action) return
    const observer = new MutationObserver(() => {
      const control = this.sdk.firstElementChild
      if (control instanceof HTMLElement && this.control !== control) {
        this.control = control
        this.#authored.clear()
        this.prepareControl(control)
      }
      this.configure()
    })
    observer.observe(this.#action, { attributeFilter: ['disabled'] })
    observer.observe(this.sdk, { childList: true })
    signal.addEventListener('abort', () => observer.disconnect(), { once: true })
  }
}

export const positionAttributes = ['side', 'align', 'side-offset', 'align-offset', 'collision-padding', 'arrow-padding', 'anchor', 'force-mount'] as const

type FloatingTag = 'ui-menu-content' | 'ui-menu-sub-content' | 'ui-popover-content' | 'ui-tooltip-content' |
  'ui-select-content' | 'ui-combobox-content'

export abstract class LoomFloatingPart<K extends FloatingTag> extends LoomSdkPart<K> {
  static override observedAttributes = [...positionAttributes, 'aria-label', 'aria-labelledby']
  protected abstract readonly offset: number
  protected readonly defaultSide?: Side
  protected readonly defaultAlign?: Alignment
  #labelledBy?: string
  #anchor?: { element: Element; selector: string }

  get side() { return this.defaultSide ? enumAttr(this, 'side', sides, this.defaultSide) : sides.find(side => side === this.getAttribute('side')) }
  set side(value: Side | undefined) { reflectStr(this, 'side', value) }
  get align() { return this.defaultAlign ? enumAttr(this, 'align', alignments, this.defaultAlign) : alignments.find(align => align === this.getAttribute('align')) }
  set align(value: Alignment | undefined) { reflectStr(this, 'align', value) }
  get sideOffset() { return numAttr(this, 'side-offset') ?? this.offset }
  set sideOffset(value: number) { reflectStr(this, 'side-offset', value) }
  get alignOffset() { return numAttr(this, 'align-offset') }
  set alignOffset(value: number | undefined) { reflectStr(this, 'align-offset', value) }
  get collisionPadding() { return numAttr(this, 'collision-padding') }
  set collisionPadding(value: number | undefined) { reflectStr(this, 'collision-padding', value) }
  get anchor(): string | Element | undefined {
    const selector = this.getAttribute('anchor')
    return selector === this.#anchor?.selector ? this.#anchor.element : selector ?? undefined
  }
  set anchor(value: string | Element | null | undefined) {
    if (value instanceof Element) {
      if (!value.id) value.id = nextId('loom-anchor')
      const id = typeof CSS === 'undefined' ? value.id : CSS.escape(value.id)
      this.#anchor = { element: value, selector: `#${id}` }
      reflectStr(this, 'anchor', this.#anchor.selector)
    } else {
      this.#anchor = undefined
      reflectStr(this, 'anchor', value)
    }
  }

  protected override render(slots: Slots) {
    this.sdk.hidden = true
    super.render(slots)
  }

  protected override configure() {
    forward(this, this.sdk, ['aria-label', 'arrow-padding'])
    const labelledBy = this.getAttribute('aria-labelledby') ?? (this.ariaLabel ? '' : undefined)
    if (labelledBy !== undefined) reflectStr(this.sdk, 'aria-labelledby', labelledBy)
    else if (this.#labelledBy !== undefined && this.sdk.getAttribute('aria-labelledby') === this.#labelledBy) {
      this.sdk.removeAttribute('aria-labelledby')
    }
    this.#labelledBy = labelledBy
    setAttributes(this.sdk, {
      side: this.side, align: this.align, 'side-offset': this.sideOffset,
      'align-offset': this.alignOffset, 'collision-padding': this.collisionPadding, anchor: this.getAttribute('anchor'),
      'keep-mounted': this.hasAttribute('force-mount') ? boolAttr(this, 'force-mount') : undefined,
    })
  }
}

export function bindDismissGuard(
  root: Element | null, signal: AbortSignal, closeOutside: () => boolean, closeEscape: () => boolean,
  preserveOutside = false,
) {
  root?.addEventListener('openchange', event => {
    if (!(event instanceof CustomEvent)) return
    const { reason, value, event: originalEvent } = event.detail ?? {}
    if ((reason === 'escape-key' && !closeEscape()) ||
      (reason === 'outside-press' && !closeOutside())) event.preventDefault()
    if (preserveOutside && originalEvent instanceof Event) {
      guardOutsidePress({ open: value, reason, originalEvent, cancel: () => event.preventDefault() })
    }
  }, { signal })
}

export function dismissButton(doc: Document, prefix: string, nodes: readonly Node[]) {
  return sdkPart(doc, 'ui-dialog-close', undefined, [
    slotPart(doc, 'button', `${prefix}-close`, nodes, {
      type: 'button', 'aria-label': 'Close', 'data-dialog-dismiss': prefix === 'dialog' ? '' : undefined,
      'data-m3-action': `${prefix}-close`, 'data-loom-slot': `${prefix}-close`,
    }),
  ])
}
