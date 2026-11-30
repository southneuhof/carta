import { type ReactNode } from 'react'
import './Snackbar.css'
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
  await import('@southneuhof/loom-m3-core/dom/snackbar.ts')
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
      data-loom-snackbar=""
    >
      <div data-slot="snackbar-message" data-loom-snackbar="">
        {children ?? <>{message}</>}
      </div>
      {(actionLabel || Boolean(action)) && (
        <button type="button" data-slot="snackbar-action" data-loom-snackbar="">
          {action ?? <>{actionLabel}</>}
        </button>
      )}
      {closable && (
        <button
          type="button"
          data-slot="snackbar-close"
          aria-label="Dismiss notification"
          data-loom-snackbar=""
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
                data-loom-snackbar=""
              >
                <path d="m6 6 12 12M18 6 6 18" data-loom-snackbar="" />
              </svg>
            </>
          )}
        </button>
      )}
    </loom-snackbar>
  )
}
