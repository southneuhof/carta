import { type ReactNode } from 'react'
import '@southneuhof/loom-m3-core/styles/sdk-slots.css'
import { type HTMLAttributes, useRipple, useWebParts } from '../lib/parts'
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
async function register() {
  await import('@southneuhof/loom-m3-core/dom/sdk-slots.ts')
}
export function MenuSubTrigger({ leading, children, trailing, ...props }: MenuSubTriggerProps) {
  useRipple()
  useWebParts(register)
  const { textValue, 'data-slot': dataSlot = 'menu-sub-trigger', ...attributes } = props
  return (
    <loom-sdk-slots>
      <ui-menu-sub-trigger {...attributes} data-slot={dataSlot} data-loom-slot={dataSlot} label={textValue}>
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
    </loom-sdk-slots>
  )
}
