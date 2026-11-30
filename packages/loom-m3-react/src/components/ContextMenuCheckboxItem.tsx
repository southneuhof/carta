import { type ComponentProps, type ReactNode } from 'react'
import { MenuItem } from './MenuItem'
import { useRipple } from '../lib/parts'
export interface ContextMenuCheckboxItemProps extends Omit<ComponentProps<typeof MenuItem>, 'data-slot'> {
  modelValue?: boolean | 'indeterminate'
  checked?: boolean | 'indeterminate'
  onCheckedChange?: (value: boolean | 'indeterminate') => void

  leading?: ReactNode
  children?: ReactNode
  trailing?: ReactNode
  indicator?: ReactNode
}

export function ContextMenuCheckboxItem({
  leading,
  children,
  trailing,
  indicator,
  ...props
}: ContextMenuCheckboxItemProps) {
  useRipple()
  const { 'data-slot': slot = 'context-menu-checkbox-item', modelValue, checked = modelValue, onCheckedChange, onSelect, closeOnSelect = true, textValue, ...attributes } = props
  return (
    <ui-menu-checkbox-item
      {...attributes}
      data-slot={slot}
      data-loom-slot={slot}
      label={textValue}
      onselect={onSelect}
      default-checked={checked === 'indeterminate' ? 'mixed' : checked?.toString()}
      oncheckedchange={(event: CustomEvent<{ value: boolean | 'mixed' }>) => {
        onCheckedChange?.(event.detail.value === 'mixed' ? 'indeterminate' : event.detail.value)
      }}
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
    </ui-menu-checkbox-item>
  )
}
