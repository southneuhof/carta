import { type ReactNode } from 'react'
import { type HTMLAttributes, useRipple } from '../lib/parts'
export interface MenuItemProps extends HTMLAttributes<
  'div',
  | 'value'
  | 'textValue'
  | 'onSelect'
  | 'data-slot'
  | 'disabled'
  | 'destructive'
  | 'shortcut'
  | 'closeOnSelect'
  | 'leading'
  | 'children'
  | 'trailing'
> {
  value?: string
  textValue?: string
  onSelect?: (event: Event) => void
  'data-slot'?: string
  disabled?: boolean
  destructive?: boolean
  shortcut?: string
  closeOnSelect?: boolean

  leading?: ReactNode
  children?: ReactNode
  trailing?: ReactNode
}

export function MenuItem({ leading, children, trailing, ...props }: MenuItemProps) {
  useRipple()
  const { onSelect, closeOnSelect, textValue, 'data-slot': dataSlot = 'menu-item', ...attributes } = props
  return (
    <ui-menu-item
      {...attributes}
      data-slot={dataSlot}
      data-loom-slot={dataSlot === 'menu-item' ? undefined : dataSlot}
      label={textValue}
      onselect={onSelect}
      close-on-select={closeOnSelect?.toString()}
    >
      {Boolean(leading) && <span data-slot={`${dataSlot}-leading`}>{leading}</span>}
      {children}
      {Boolean(trailing) && <span data-slot={`${dataSlot}-trailing`}>{trailing}</span>}
    </ui-menu-item>
  )
}
