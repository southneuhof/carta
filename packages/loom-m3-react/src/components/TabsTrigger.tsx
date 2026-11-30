import { type ReactNode } from 'react'
import { type HTMLAttributes, useRipple } from '../lib/parts'
export interface TabsTriggerProps extends HTMLAttributes<'button', 'value' | 'icon' | 'children'> {
  value: string

  icon?: ReactNode
  children?: ReactNode
}

export function TabsTrigger({ icon, children, ...props }: TabsTriggerProps) {
  useRipple()
  const { value, disabled, ...attributes } = props
  return (
    <ui-tabs-tab value={value} disabled={disabled}>
      <button {...attributes} disabled={disabled} type="button" data-slot="tabs-trigger">
        {Boolean(icon) && (
          <ui-tabs-tab-icon data-slot="tabs-trigger-icon" aria-hidden="true">
            {icon}
          </ui-tabs-tab-icon>
        )}
        {children}
      </button>
    </ui-tabs-tab>
  )
}
