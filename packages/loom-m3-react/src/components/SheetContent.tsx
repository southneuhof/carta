import { type ReactNode } from 'react'
import '@southneuhof/loom-m3-web/styles.css'
import type { SheetSide } from '@southneuhof/loom-m3-core'
import { SheetClose } from './SheetClose'
import { type HTMLAttributes, useWebParts } from '../lib/parts'
export interface SheetContentProps extends HTMLAttributes<
  'div',
  | 'side'
  | 'showDragHandle'
  | 'showClose'
  | 'closeOnOutsideClick'
  | 'closeOnEscape'
  | 'initialFocus'
  | 'finalFocus'
  | 'children'
  | 'closeIcon'
> {
  side?: SheetSide
  showDragHandle?: boolean
  showClose?: boolean
  closeOnOutsideClick?: boolean
  closeOnEscape?: boolean
  initialFocus?: string
  finalFocus?: string

  children?: ReactNode
  closeIcon?: ReactNode
}
async function register() {
  const { defineSheetContent } = await import('@southneuhof/loom-m3-web/sheet-content')
  defineSheetContent()
}
export function SheetContent({ children, closeIcon, ...props }: SheetContentProps) {
  useWebParts(register)
  const {
    side = 'right',
    showDragHandle = side === 'bottom',
    showClose = side !== 'bottom',
    closeOnOutsideClick = true,
    closeOnEscape = true,
    initialFocus,
    finalFocus,
    ...attributes
  } = props
  return (
    <>
      <ui-dialog-backdrop
        data-slot="sheet-overlay"
        data-loom-slot="sheet-overlay"
        className="m3-scrim-motion"
        hidden
        data-loom-sheet-content=""
      />
      <ui-dialog-content
        {...attributes}
        data-slot="sheet-content"
        data-loom-slot="sheet-content"
        data-side={side}
        initial-focus={initialFocus}
        final-focus={finalFocus}
        hidden
        data-loom-sheet-content=""
      >
        {showDragHandle && <div data-slot="sheet-handle" aria-hidden="true" data-loom-sheet-content="" />}
        <loom-sheet-content
          data-close-outside={String(closeOnOutsideClick)}
          data-close-escape={String(closeOnEscape)}
          data-loom-sheet-content=""
        >
          {children}
          {showClose && (
            <SheetClose ariaLabel="Close" data-loom-sheet-content="">
              {closeIcon ?? (
                <>
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                    data-loom-sheet-content=""
                  >
                    <path d="m6 6 12 12M18 6 6 18" data-loom-sheet-content="" />
                  </svg>
                </>
              )}
            </SheetClose>
          )}
        </loom-sheet-content>
      </ui-dialog-content>
    </>
  )
}
