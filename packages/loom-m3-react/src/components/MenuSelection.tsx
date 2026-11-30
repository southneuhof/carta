import { ContextMenuCheckboxItem, type ContextMenuCheckboxItemProps } from './ContextMenuCheckboxItem'
import { ContextMenuRadioGroup, type ContextMenuRadioGroupProps } from './ContextMenuRadioGroup'
import { ContextMenuRadioItem, type ContextMenuRadioItemProps } from './ContextMenuRadioItem'

export function MenuCheckboxItem(props: ContextMenuCheckboxItemProps) {
  return <ContextMenuCheckboxItem {...props} data-slot="menu-checkbox-item" />
}

export function MenuRadioGroup(props: ContextMenuRadioGroupProps) {
  return <ContextMenuRadioGroup {...props} data-slot="menu-radio-group" />
}

export function MenuRadioItem(props: ContextMenuRadioItemProps) {
  return <ContextMenuRadioItem {...props} data-slot="menu-radio-item" />
}
