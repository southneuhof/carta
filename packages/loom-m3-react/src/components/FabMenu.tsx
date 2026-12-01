import { createContext, useEffect, useId, useRef, type ReactNode } from 'react'
import type { FabMenuColor } from '@southneuhof/loom-m3-core'
import { add } from '@southneuhof/loom-m3-core/icons'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import type { HTMLAttributes } from '../lib/attributes'
import { CloseIcon, Icon } from '../lib/CloseIcon'
import { useRipple } from '../lib/useRipple'
import { useValue } from '../lib/useValue'

export interface FabMenuProps extends HTMLAttributes<'div', 'color'> {
  color?: FabMenuColor
  ariaLabel?: string
  closeAriaLabel?: string
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  disabled?: boolean
  icon?: ReactNode
  closeIcon?: ReactNode
}

export const FabMenuClose = createContext<(() => void) | null>(null)

export function FabMenu({
  icon, closeIcon, children, color = 'primary', ariaLabel = 'Actions', closeAriaLabel = 'Close actions',
  open, defaultOpen = false, onOpenChange, disabled, className, onKeyDown, ...props
}: FabMenuProps) {
  useRipple()
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const [shown, setOpen] = useValue(open, defaultOpen, onOpenChange)
  const listId = useId()
  const state = shown ? 'open' : 'closed'

  useEffect(() => {
    const host = root.current
    if (!shown || !host) return
    function outside(event: MouseEvent) {
      if (host && !event.composedPath().includes(host)) setOpen(false)
    }
    host.ownerDocument.addEventListener('click', outside, true)
    return () => host.ownerDocument.removeEventListener('click', outside, true)
  }, [shown, setOpen])

  function close() {
    setOpen(false)
    trigger.current?.focus()
  }

  return (
    <div
      {...props}
      ref={root}
      data-slot="fab-menu"
      data-state={state}
      data-color={color}
      className={cn(className)}
      onKeyDown={event => {
        onKeyDown?.(event)
        if (event.defaultPrevented || event.key !== 'Escape' || !shown) return
        event.preventDefault()
        event.stopPropagation()
        close()
      }}
    >
      <button
        ref={trigger}
        type="button"
        disabled={disabled}
        data-slot="fab-menu-trigger"
        data-m3-action="fab-menu-trigger"
        data-state={state}
        aria-label={shown ? closeAriaLabel : ariaLabel}
        aria-expanded={shown}
        aria-controls={listId}
        onClick={() => {
          setOpen(!shown)
          if (!shown) trigger.current?.focus()
        }}
      >
        <span data-fab-icon="add" aria-hidden="true">
          {icon ?? <Icon icon={add} data-slot="fab-menu-add" width="24" height="24" aria-hidden="true" />}
        </span>
        <span data-fab-icon="close" aria-hidden="true">
          {closeIcon ?? <CloseIcon data-slot="fab-menu-close" width="24" height="24" />}
        </span>
      </button>
      <div id={listId} role="group" aria-label={ariaLabel} data-slot="fab-menu-list" hidden={!shown}>
        <FabMenuClose.Provider value={close}>{children}</FabMenuClose.Provider>
      </div>
    </div>
  )
}
