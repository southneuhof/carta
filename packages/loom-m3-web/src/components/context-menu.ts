import { SUBMENU_SIDE_OFFSET } from '@southneuhof/loom-m3-core/contracts'
import { bindContextMenuHold } from '@southneuhof/loom-m3-core/dom/context-menu'
import { boolAttr, defineElement, numAttr, reflectBool, reflectStr, setAttributes } from '../internal/dom.js'
import { LoomMenuAction, LoomMenuCheck, LoomMenuDivider, LoomMenuPanel, LoomMenuRadioChoice, LoomMenuRadioChoices, LoomMenuRoot, LoomMenuSection, LoomMenuSectionLabel, LoomMenuSub, LoomMenuSubAction, LoomMenuSubPanel } from '../internal/menu.js'
import { LoomSdkPart } from '../internal/sdk-part.js'

export class LoomContextMenuElement extends LoomMenuRoot {
  get pressOpenDelay() { return numAttr(this, 'press-open-delay') ?? 700 }
  set pressOpenDelay(value: number) { reflectStr(this, 'press-open-delay', value) }
}

export class LoomContextMenuTriggerElement extends LoomSdkPart<'ui-menu-context-trigger'> {
  static override observedAttributes = ['disabled', 'tabindex', 'aria-label']
  protected readonly tag = 'ui-menu-context-trigger'

  get disabled() { return boolAttr(this, 'disabled') }
  set disabled(value: boolean) { reflectBool(this, 'disabled', value) }

  protected override configure() {
    setAttributes(this.sdk, {
      disabled: this.disabled, tabindex: numAttr(this, 'tabindex') ?? (this.disabled ? undefined : 0),
      'aria-haspopup': 'menu', 'aria-label': this.ariaLabel,
    })
  }

  protected override listen(signal: AbortSignal) {
    const root = this.closest('loom-context-menu')
    const cleanup = bindContextMenuHold(this.sdk, () => root instanceof LoomContextMenuElement ? root.pressOpenDelay : 700, () => this.disabled)
    signal.addEventListener('abort', cleanup, { once: true })
  }
}

export class LoomContextMenuContentElement extends LoomMenuPanel<'ui-menu-content'> {
  protected readonly tag = 'ui-menu-content'
  protected readonly offset = SUBMENU_SIDE_OFFSET
  protected override readonly defaultSide = 'right'
  protected override readonly defaultAlign = 'start'
}
export class LoomContextMenuItemElement extends LoomMenuAction {}
export class LoomContextMenuCheckboxItemElement extends LoomMenuCheck {}
export class LoomContextMenuRadioGroupElement extends LoomMenuRadioChoices {}
export class LoomContextMenuRadioItemElement extends LoomMenuRadioChoice {}
export class LoomContextMenuGroupElement extends LoomMenuSection {}
export class LoomContextMenuLabelElement extends LoomMenuSectionLabel {}
export class LoomContextMenuSeparatorElement extends LoomMenuDivider {}
export class LoomContextMenuSubElement extends LoomMenuSub {}
export class LoomContextMenuSubTriggerElement extends LoomMenuSubAction {}
export class LoomContextMenuSubContentElement extends LoomMenuSubPanel {}

export function defineContextMenuTrigger() { defineElement('loom-context-menu-trigger', LoomContextMenuTriggerElement) }

export function defineContextMenuContent() { defineElement('loom-context-menu-content', LoomContextMenuContentElement) }

export function defineContextMenuItem() { defineElement('loom-context-menu-item', LoomContextMenuItemElement) }

export function defineContextMenuCheckboxItem() { defineElement('loom-context-menu-checkbox-item', LoomContextMenuCheckboxItemElement) }

export function defineContextMenuRadioGroup() { defineElement('loom-context-menu-radio-group', LoomContextMenuRadioGroupElement) }

export function defineContextMenuRadioItem() { defineElement('loom-context-menu-radio-item', LoomContextMenuRadioItemElement) }

export function defineContextMenuGroup() { defineElement('loom-context-menu-group', LoomContextMenuGroupElement) }

export function defineContextMenuLabel() { defineElement('loom-context-menu-label', LoomContextMenuLabelElement) }

export function defineContextMenuSeparator() { defineElement('loom-context-menu-separator', LoomContextMenuSeparatorElement) }

export function defineContextMenuSub() { defineElement('loom-context-menu-sub', LoomContextMenuSubElement) }

export function defineContextMenuSubTrigger() { defineElement('loom-context-menu-sub-trigger', LoomContextMenuSubTriggerElement) }

export function defineContextMenuSubContent() { defineElement('loom-context-menu-sub-content', LoomContextMenuSubContentElement) }

export function defineContextMenu() {
  defineElement('loom-context-menu', LoomContextMenuElement)
  defineContextMenuTrigger()
  defineContextMenuContent()
  defineContextMenuItem()
  defineContextMenuCheckboxItem()
  defineContextMenuRadioGroup()
  defineContextMenuRadioItem()
  defineContextMenuGroup()
  defineContextMenuLabel()
  defineContextMenuSeparator()
  defineContextMenuSub()
  defineContextMenuSubTrigger()
  defineContextMenuSubContent()
}

declare global {
  interface HTMLElementTagNameMap {
    'loom-context-menu': LoomContextMenuElement
    'loom-context-menu-checkbox-item': LoomContextMenuCheckboxItemElement
    'loom-context-menu-content': LoomContextMenuContentElement
    'loom-context-menu-group': LoomContextMenuGroupElement
    'loom-context-menu-item': LoomContextMenuItemElement
    'loom-context-menu-label': LoomContextMenuLabelElement
    'loom-context-menu-radio-group': LoomContextMenuRadioGroupElement
    'loom-context-menu-radio-item': LoomContextMenuRadioItemElement
    'loom-context-menu-separator': LoomContextMenuSeparatorElement
    'loom-context-menu-sub': LoomContextMenuSubElement
    'loom-context-menu-sub-content': LoomContextMenuSubContentElement
    'loom-context-menu-sub-trigger': LoomContextMenuSubTriggerElement
    'loom-context-menu-trigger': LoomContextMenuTriggerElement
  }
}
