import { useRef, type ReactNode } from 'react'
import { type HTMLAttributes, useWebParts } from '../lib/parts'
import { isBoolean, type WebValueChangeHandler, useWebValue } from '../lib/use-web-value'
export interface DialogProps extends HTMLAttributes<
  'div',
  'defaultOpen' | 'modal' | 'closeOnOutsidePress' | 'children'
> {
  defaultOpen?: boolean
  open?: boolean
  onOpenChange?: WebValueChangeHandler<boolean>
  modal?: boolean
  closeOnOutsidePress?: boolean

  children?: ReactNode
}
async function register() {
  await import('@ui-sdk/web/dialog')
}
export function Dialog({ children, ...props }: DialogProps) {
  useWebParts(register)
  const { defaultOpen, open, onOpenChange, modal, closeOnOutsidePress, ...attributes } = props
  const host = useRef<HTMLElement>(null)
  useWebValue(host, 'open', open, onOpenChange, isBoolean)
  return (
    <ui-dialog
      {...attributes}
      ref={host}
      data-slot="dialog"
      default-open={open ?? defaultOpen}
      modal={modal?.toString()}
      close-on-outside-press={closeOnOutsidePress?.toString()}
    >
      {children}
    </ui-dialog>
  )
}
