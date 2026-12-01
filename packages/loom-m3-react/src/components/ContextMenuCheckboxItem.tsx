import type { ReactNode } from 'react'
import { check } from '@southneuhof/loom-m3-core/icons'
import { Icon } from '../lib/CloseIcon'
import { useValue } from '../lib/useValue'
import { MenuItem, type MenuItemProps } from './MenuItem'

type Checked = boolean | 'indeterminate'

export interface ContextMenuCheckboxItemProps extends Omit<MenuItemProps, 'children' | 'defaultChecked'> {
  modelValue?: Checked
  checked?: Checked
  defaultChecked?: Checked
  onCheckedChange?: (value: Checked) => void
  indicator?: ReactNode
  children?: ReactNode | ((scope: { modelValue: Checked }) => ReactNode)
}

export function ContextMenuCheckboxItem({
  modelValue, checked = modelValue, defaultChecked = false, onCheckedChange, onSelect, as, asChild, children, trailing,
  indicator, 'data-slot': slot = 'context-menu-checkbox-item', ...props
}: ContextMenuCheckboxItemProps) {
  const [selected, setChecked] = useValue(checked, defaultChecked, onCheckedChange)
  const body = typeof children === 'function' ? children({ modelValue: selected }) : children
  return (
    <MenuItem {...props} as={as} asChild={asChild} data-slot={slot} role="menuitemcheckbox"
      aria-checked={selected === 'indeterminate' ? 'mixed' : selected}
      data-state={selected === 'indeterminate' ? 'indeterminate' : selected ? 'checked' : 'unchecked'}
      onSelect={event => {
        onSelect?.(event)
        setChecked(selected !== true)
      }}>
      {asChild || as === 'template' ? body : <>
        {body}
        {trailing != null && <span data-slot={slot + '-trailing'}>{trailing}</span>}
        {selected && <span data-slot={slot + '-indicator'} aria-hidden="true">{indicator ?? <Icon icon={check} width="24" height="24" />}</span>}
      </>}
    </MenuItem>
  )
}
