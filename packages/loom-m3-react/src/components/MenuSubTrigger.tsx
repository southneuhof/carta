import { type ReactNode } from 'react'
import { type HTMLAttributes, useRipple } from '../lib/parts'
export interface MenuSubTriggerProps extends HTMLAttributes<
  'div',
  'disabled' | 'textValue' | 'data-slot' | 'leading' | 'children' | 'trailing'
> {
  disabled?: boolean
  textValue?: string
  'data-slot'?: string

  leading?: ReactNode
  children?: ReactNode
  trailing?: ReactNode
}
export function MenuSubTrigger({ leading, children, trailing, ...props }: MenuSubTriggerProps) {
  useRipple()
  const { textValue, 'data-slot': dataSlot = 'menu-sub-trigger', ...attributes } = props
  const action = dataSlot === 'context-menu-sub-trigger' ? dataSlot : 'menu-sub-trigger'
  return (
    <ui-menu-sub-trigger {...attributes} data-slot={dataSlot} data-m3-action={action} label={textValue}>
      {Boolean(leading) && (
        <span data-slot="menu-sub-trigger-leading" aria-hidden="true">
          {leading}
        </span>
      )}
      {children}
      {Boolean(trailing) && <span data-slot="menu-sub-trigger-trailing">{trailing}</span>}
      <span data-slot="menu-sub-trigger-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
          <path d="m9 6 6 6-6 6z" />
        </svg>
      </span>
    </ui-menu-sub-trigger>
  )
}
