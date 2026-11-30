import { type ComponentProps, type ReactNode } from 'react'
import { MenuItem } from './MenuItem'
import { useRipple } from '../lib/parts'
export interface ContextMenuRadioItemProps extends Omit<ComponentProps<typeof MenuItem>, 'data-slot'> {
  value: string

  leading?: ReactNode
  children?: ReactNode
  trailing?: ReactNode
  indicator?: ReactNode
}

export function ContextMenuRadioItem({
  leading,
  children,
  trailing,
  indicator,
  ...props
}: ContextMenuRadioItemProps) {
  useRipple()
  const { 'data-slot': slot = 'context-menu-radio-item', onSelect, closeOnSelect = true, textValue, ...attributes } = props
  return (
    <ui-menu-radio-item
      {...attributes}
      data-slot={slot}
      data-loom-slot={slot}
      label={textValue}
      onselect={onSelect}
      close-on-select={closeOnSelect?.toString()}
    >
      {Boolean(leading) && <span data-slot={slot + '-leading'}>{leading}</span>}
      {children}
      {Boolean(trailing) && <span data-slot={slot + '-trailing'}>{trailing}</span>}
      <ui-menu-item-indicator
        data-slot={slot + '-indicator'}
        data-loom-slot={slot + '-indicator'}
        aria-hidden="true"
      >
        {indicator ?? <>✓</>}
      </ui-menu-item-indicator>
    </ui-menu-radio-item>
  )
}
