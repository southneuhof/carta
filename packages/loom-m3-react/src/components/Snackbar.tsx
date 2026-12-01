import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import type { HTMLAttributes } from '../lib/attributes'
import { CloseIcon } from '../lib/CloseIcon'
import { useRipple } from '../lib/useRipple'
import { useValue } from '../lib/useValue'

export interface SnackbarProps extends HTMLAttributes<'div'> {
  message?: string
  actionLabel?: string
  closable?: boolean
  duration?: number
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  onAction?: () => void
  onClose?: () => void
  action?: ReactNode
  closeIcon?: ReactNode
}

export function Snackbar({
  children, action, closeIcon, message, actionLabel, closable, duration = 4000,
  open, defaultOpen = false, onOpenChange, onAction, onClose, className, ...props
}: SnackbarProps) {
  useRipple()
  const [shown, setOpen] = useValue(open, defaultOpen, onOpenChange)

  const close = useRef(setOpen)
  useLayoutEffect(() => {
    close.current = setOpen
  }, [setOpen])

  useEffect(() => {
    if (!shown || duration <= 0) return
    const timer = window.setTimeout(() => close.current(false), duration)
    return () => window.clearTimeout(timer)
  }, [shown, duration])

  if (!shown) return null
  return (
    <div {...props} role="status" aria-live="polite" data-slot="snackbar" className={cn(className)}>
      <div data-slot="snackbar-message">{children ?? message}</div>
      {(actionLabel || action != null) && (
        <button type="button" data-slot="snackbar-action" onClick={() => {
          setOpen(false)
          onAction?.()
        }}>
          {action ?? actionLabel}
        </button>
      )}
      {closable && (
        <button type="button" data-slot="snackbar-close" aria-label="Dismiss notification" onClick={() => {
          setOpen(false)
          onClose?.()
        }}>
          {closeIcon ?? <CloseIcon data-slot="snackbar-close-icon" width="20" height="20" />}
        </button>
      )}
    </div>
  )
}
