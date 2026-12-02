import { defineElement } from '../internal/dom.js'
import { LoomMenuAction, LoomMenuCheck, LoomMenuDivider, LoomMenuPanelContent, LoomMenuRadioChoice, LoomMenuRadioChoices, LoomMenuRoot, LoomMenuSection, LoomMenuSectionLabel, LoomMenuSub, LoomMenuSubAction, LoomMenuSubPanel } from '../internal/menu.js'
import { LoomOverlayAction } from '../internal/overlay.js'

export class LoomMenuElement extends LoomMenuRoot {}
export class LoomMenuTriggerElement extends LoomOverlayAction<'ui-menu-trigger'> { protected readonly tag = 'ui-menu-trigger' }
export class LoomMenuContentElement extends LoomMenuPanelContent {}
export class LoomMenuItemElement extends LoomMenuAction {}
export class LoomMenuCheckboxItemElement extends LoomMenuCheck {}
export class LoomMenuRadioGroupElement extends LoomMenuRadioChoices {}
export class LoomMenuRadioItemElement extends LoomMenuRadioChoice {}
export class LoomMenuGroupElement extends LoomMenuSection {}
export class LoomMenuLabelElement extends LoomMenuSectionLabel {}
export class LoomMenuSeparatorElement extends LoomMenuDivider {}
export class LoomMenuSubElement extends LoomMenuSub {}
export class LoomMenuSubTriggerElement extends LoomMenuSubAction {}
export class LoomMenuSubContentElement extends LoomMenuSubPanel {}

export function defineMenuTrigger() { defineElement('loom-menu-trigger', LoomMenuTriggerElement) }

export function defineMenuContent() { defineElement('loom-menu-content', LoomMenuContentElement) }

export function defineMenuItem() { defineElement('loom-menu-item', LoomMenuItemElement) }

export function defineMenuCheckboxItem() { defineElement('loom-menu-checkbox-item', LoomMenuCheckboxItemElement) }

export function defineMenuRadioGroup() { defineElement('loom-menu-radio-group', LoomMenuRadioGroupElement) }

export function defineMenuRadioItem() { defineElement('loom-menu-radio-item', LoomMenuRadioItemElement) }

export function defineMenuGroup() { defineElement('loom-menu-group', LoomMenuGroupElement) }

export function defineMenuLabel() { defineElement('loom-menu-label', LoomMenuLabelElement) }

export function defineMenuSeparator() { defineElement('loom-menu-separator', LoomMenuSeparatorElement) }

export function defineMenuSub() { defineElement('loom-menu-sub', LoomMenuSubElement) }

export function defineMenuSubTrigger() { defineElement('loom-menu-sub-trigger', LoomMenuSubTriggerElement) }

export function defineMenuSubContent() { defineElement('loom-menu-sub-content', LoomMenuSubContentElement) }

export function defineMenu() {
  defineElement('loom-menu', LoomMenuElement)
  defineMenuTrigger()
  defineMenuContent()
  defineMenuItem()
  defineMenuCheckboxItem()
  defineMenuRadioGroup()
  defineMenuRadioItem()
  defineMenuGroup()
  defineMenuLabel()
  defineMenuSeparator()
  defineMenuSub()
  defineMenuSubTrigger()
  defineMenuSubContent()
}

declare global {
  interface HTMLElementTagNameMap {
    'loom-menu': LoomMenuElement
    'loom-menu-checkbox-item': LoomMenuCheckboxItemElement
    'loom-menu-content': LoomMenuContentElement
    'loom-menu-group': LoomMenuGroupElement
    'loom-menu-item': LoomMenuItemElement
    'loom-menu-label': LoomMenuLabelElement
    'loom-menu-radio-group': LoomMenuRadioGroupElement
    'loom-menu-radio-item': LoomMenuRadioItemElement
    'loom-menu-separator': LoomMenuSeparatorElement
    'loom-menu-sub': LoomMenuSubElement
    'loom-menu-sub-content': LoomMenuSubContentElement
    'loom-menu-sub-trigger': LoomMenuSubTriggerElement
    'loom-menu-trigger': LoomMenuTriggerElement
  }
}
