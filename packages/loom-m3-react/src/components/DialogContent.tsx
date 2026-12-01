import type { ReactNode } from 'react'
import type { DialogVariant } from '@southneuhof/loom-m3-core'
import { CloseIcon } from '../lib/CloseIcon'
import { ModalSurface } from '../lib/ModalSurface'
import type { HTMLAttributes } from '../lib/attributes'
import type { PrimitiveOptions } from '../lib/Primitive'
import type { ModalInteractionProps, ModalTeleport } from '../lib/modal'
import { DialogClose } from './DialogClose'

export interface DialogContentProps extends HTMLAttributes<'div'>, PrimitiveOptions, ModalInteractionProps {
  variant?: DialogVariant
  teleport?: ModalTeleport
  showClose?: boolean
  icon?: ReactNode
  closeIcon?: ReactNode
}

export function DialogContent({ variant = 'basic', showClose, icon, closeIcon, children, ...props }: DialogContentProps) {
  return (
    <ModalSurface {...props} kind="dialog" motion={variant === 'basic'} fullScreen={variant === 'fullscreen'}
      data-variant={variant} data-show-close={showClose || undefined}>
      {icon != null && <div data-slot="dialog-icon">{icon}</div>}
      {children}
      {showClose && <DialogClose ariaLabel="Close" data-dialog-dismiss="">{closeIcon ?? <CloseIcon />}</DialogClose>}
    </ModalSurface>
  )
}
