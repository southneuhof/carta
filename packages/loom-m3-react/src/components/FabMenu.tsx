import { useId, useRef, type ReactNode } from 'react'
import type { FabMenuColor } from '@southneuhof/loom-m3-core'
import { type HTMLAttributes, useRipple, useWebParts } from '../lib/parts'
import { isBoolean, useWebValue, type WebValueChangeHandler } from '../lib/use-web-value'
export interface FabMenuProps extends HTMLAttributes<
  'div',
  'color' | 'ariaLabel' | 'closeAriaLabel' | 'open' | 'disabled' | 'icon' | 'closeIcon' | 'children'
> {
  color?: FabMenuColor
  ariaLabel?: string
  closeAriaLabel?: string
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: WebValueChangeHandler<boolean>
  disabled?: boolean

  icon?: ReactNode
  closeIcon?: ReactNode
  children?: ReactNode
}
async function register() {
  const { defineFabMenu, installFabMenu } = await import('@southneuhof/loom-m3-web/fab-menu')
  defineFabMenu()
  installFabMenu()
}
export function FabMenu({ icon, closeIcon, children, ...props }: FabMenuProps) {
  const reactId = useId()
  useRipple()
  useWebParts(register)
  const {
    color = 'primary',
    ariaLabel = 'Actions',
    closeAriaLabel = 'Close actions',
    open,
    defaultOpen = false,
    onOpenChange,
    disabled,
    ...attributes
  } = props
  const host = useRef<HTMLElement>(null)
  useWebValue(host, 'open', open, onOpenChange, isBoolean)
  const shown = open ?? defaultOpen
  const listId = `m3-fab-menu-${reactId}`
  const state = shown ? 'open' : 'closed'
  return (
    <loom-fab-menu
      {...attributes}
      ref={host}
      data-slot="fab-menu"
      data-state={state}
      data-color={color}
      data-close-label={closeAriaLabel}
    >
      <button
        type="button"
        disabled={disabled}
        data-slot="fab-menu-trigger"
        data-m3-action="fab-menu-trigger"
        data-state={state}
        aria-label={shown ? closeAriaLabel : ariaLabel}
        aria-expanded={shown}
        aria-controls={listId}
      >
        <span data-fab-icon="add" aria-hidden="true">
          {icon ?? (
            <>
              <svg
                data-slot="fab-menu-add"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M5 12h14M12 5v14" />
              </svg>
            </>
          )}
        </span>
        <span data-fab-icon="close" aria-hidden="true">
          {closeIcon ?? (
            <>
              <svg
                data-slot="fab-menu-close"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="m6 6 12 12M18 6 6 18" />
              </svg>
            </>
          )}
        </span>
      </button>
      <div
        id={listId}
        role="group"
        aria-label={ariaLabel}
        data-slot="fab-menu-list"
        hidden={!shown}
      >
        {children}
      </div>
    </loom-fab-menu>
  )
}
