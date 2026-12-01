import { useContext, type ContextType, type ReactNode } from 'react'
import { check } from '@southneuhof/loom-m3-core/icons'
import { Icon } from '../lib/CloseIcon'
import { MenuRadioContext } from './ContextMenuRadioGroup'
import { MenuItem, type MenuItemProps } from './MenuItem'

export interface ContextMenuRadioItemProps extends Omit<MenuItemProps, 'value'> {
  value: NonNullable<ContextType<typeof MenuRadioContext>>['value']
  indicator?: ReactNode
}

export function ContextMenuRadioItem({
  value, as, asChild, children, trailing, indicator, onSelect, 'data-slot': slot = 'context-menu-radio-item', ...props
}: ContextMenuRadioItemProps) {
  const group = useContext(MenuRadioContext)
  const checked = group?.value === value
  return (
    <MenuItem {...props} as={as} asChild={asChild} data-slot={slot} role="menuitemradio" aria-checked={checked}
      data-state={checked ? 'checked' : 'unchecked'} onSelect={event => {
        onSelect?.(event)
        group?.select(value)
      }}>
      {asChild || as === 'template' ? children : <>
        {children}
        {trailing != null && <span data-slot={slot + '-trailing'}>{trailing}</span>}
        {checked && <span data-slot={slot + '-indicator'} aria-hidden="true">{indicator ?? <Icon icon={check} width="24" height="24" />}</span>}
      </>}
    </MenuItem>
  )
}
