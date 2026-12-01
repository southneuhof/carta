import { type ReactNode } from 'react'
import '@southneuhof/loom-m3-core/web/styles.css'
import type { DialogVariant } from '@southneuhof/loom-m3-core/types'
import { cn } from '@southneuhof/loom-m3-core'
import { type HTMLAttributes, useRipple } from '../lib/parts'
export interface DialogContentProps extends HTMLAttributes<
  'div',
  'variant' | 'initialFocus' | 'finalFocus' | 'children'
> {
  variant?: DialogVariant
  initialFocus?: string
  finalFocus?: string
  showClose?: boolean
  icon?: ReactNode
  closeIcon?: ReactNode

  children?: ReactNode
}

export function DialogContent({ children, icon, closeIcon, ...props }: DialogContentProps) {
  useRipple()
  const { variant = 'basic', initialFocus, finalFocus, showClose, className, ...attributes } = props
  const body = (
    <>
      {icon && <div data-slot="dialog-icon">{icon}</div>}
      {children}
      {showClose && (
        <ui-dialog-close>
          <button type="button" data-slot="dialog-close" data-m3-action="dialog-close" aria-label="Close" data-dialog-dismiss="">
            {closeIcon ?? (
              <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none"
                stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="m6 6 12 12M18 6 6 18" />
              </svg>
            )}
          </button>
        </ui-dialog-close>
      )}
    </>
  )
  return (
    <>
      <ui-dialog-backdrop
        data-slot="dialog-overlay"
        data-variant={variant}
        className={cn([variant === 'basic' && 'm3-scrim-motion'])}
        hidden
      />
      <ui-dialog-content
        {...attributes}
        data-slot="dialog-content"
        data-variant={variant}
        data-show-close={showClose || undefined}
        initial-focus={initialFocus}
        final-focus={finalFocus}
        className={cn([variant === 'basic' && 'm3-dialog-motion', className])}
        hidden
      >
        {variant === 'basic' ? <div data-slot="dialog-body">{body}</div> : body}
      </ui-dialog-content>
    </>
  )
}
