import { createContext, type ReactNode } from 'react'
import { useValue } from '../lib/useValue'
import { MenuGroup, type MenuGroupProps } from './MenuGroup'

type RadioValue = string | number | bigint | object | null

export const MenuRadioContext = createContext<{ value: RadioValue; select: (value: RadioValue) => void } | null>(null)

export interface ContextMenuRadioGroupProps extends Omit<MenuGroupProps, 'defaultValue' | 'children'> {
  modelValue?: RadioValue
  defaultValue?: RadioValue
  onValueChange?: (value: RadioValue) => void
  children?: ReactNode | ((scope: { modelValue: RadioValue }) => ReactNode)
}

export function ContextMenuRadioGroup({
  modelValue, defaultValue = '', onValueChange, children, 'data-slot': slot = 'context-menu-radio-group', ...props
}: ContextMenuRadioGroupProps) {
  const [value, select] = useValue(modelValue, defaultValue, onValueChange)
  return (
    <MenuRadioContext.Provider value={{ value, select }}>
      <MenuGroup {...props} data-slot={slot}>{typeof children === 'function' ? children({ modelValue: value }) : children}</MenuGroup>
    </MenuRadioContext.Provider>
  )
}
