import '@southneuhof/loom-m3-web/styles.css'
import { type ReactNode } from 'react'
import { type HTMLAttributes, useRipple, useWebParts } from '../lib/parts'
export interface SnackbarProps extends HTMLAttributes<
  'div',
  'message' | 'actionLabel' | 'closable' | 'duration' | 'open' | 'children' | 'action' | 'closeIcon'
> {
  message?: string
  actionLabel?: string
  closable?: boolean
  duration?: number
  open?: boolean
  onOpenChange?: (open: boolean) => void
  onAction?: () => void

  children?: ReactNode
  action?: ReactNode
  closeIcon?: ReactNode
}
async function register() {
  const { defineSnackbar } = await import('@southneuhof/loom-m3-web/snackbar')
  defineSnackbar()
}
export function Snackbar({ children, action, closeIcon, ...props }: SnackbarProps) {
  useRipple()
  useWebParts(register)
  const { message, actionLabel, closable, duration = 4000, open = false, onOpenChange, onAction, ...attributes } = props
  return (
    <loom-snackbar
      {...attributes}
      role="status"
      aria-live="polite"
      data-slot="snackbar"
      hidden={!open}
      onclose={() => onOpenChange?.(false)}
      onaction={() => { onOpenChange?.(false); onAction?.() }}
      data-duration={duration}
    >
      <div data-slot="snackbar-message">
        {children ?? <>{message}</>}
      </div>
      {(actionLabel || Boolean(action)) && (
        <button type="button" data-slot="snackbar-action">
          {action ?? <>{actionLabel}</>}
        </button>
      )}
      {closable && (
        <button
          type="button"
          data-slot="snackbar-close"
          aria-label="Dismiss notification"
        >
          {closeIcon ?? (
            <>
              <svg
                data-slot="snackbar-close-icon"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="m6 6 12 12M18 6 6 18" />
              </svg>
            </>
          )}
        </button>
      )}
    </loom-snackbar>
  )
}
