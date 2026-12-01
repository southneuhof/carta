import type { ReactNode } from 'react'
import type { SheetSide } from '@southneuhof/loom-m3-core'
import { resolveSheetDefaults } from '@southneuhof/loom-m3-core/contracts'
import { CloseIcon } from '../lib/CloseIcon'
import { ModalSurface } from '../lib/ModalSurface'
import type { HTMLAttributes } from '../lib/attributes'
import type { ModalInteractionProps } from '../lib/modal'
import { SheetClose } from './SheetClose'

export interface SheetContentProps extends HTMLAttributes<'div'>, ModalInteractionProps {
  side?: SheetSide
  showDragHandle?: boolean
  showClose?: boolean
  closeIcon?: ReactNode
}

export function SheetContent({ side = 'right', showDragHandle, showClose, closeIcon, children, ...props }: SheetContentProps) {
  const sheet = resolveSheetDefaults(side, showDragHandle, showClose)
  return (
    <ModalSurface {...props} kind="sheet" motion data-side={side}>
      {sheet.showDragHandle && <div data-slot="sheet-handle" aria-hidden="true" />}
      {children}
      {sheet.showCloseButton && <SheetClose ariaLabel="Close">{closeIcon ?? <CloseIcon />}</SheetClose>}
    </ModalSurface>
  )
}
