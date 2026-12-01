import { useRef, type ReactNode } from 'react'
import '@southneuhof/loom-m3-web/styles.css'
import { type HTMLAttributes, useWebParts } from '../lib/parts'
import { isBoolean, type WebValueChangeHandler, useWebValue } from '../lib/use-web-value'
export interface SheetProps extends HTMLAttributes<
  'div',
  'open' | 'defaultOpen' | 'modal' | 'closeOnOutsidePress' | 'children'
> {
  open?: boolean
  onOpenChange?: WebValueChangeHandler<boolean>
  defaultOpen?: boolean
  modal?: boolean
  closeOnOutsidePress?: boolean

  children?: ReactNode
}
async function register() {
  const { defineSdkSlots } = await import('@southneuhof/loom-m3-web/sdk-slots')
  defineSdkSlots()
  await import('@ui-sdk/web/dialog')
}
export function Sheet({ children, ...props }: SheetProps) {
  useWebParts(register)
  const { open, defaultOpen, onOpenChange, modal = true, closeOnOutsidePress = true, ...attributes } = props
  const host = useRef<HTMLElement>(null)
  useWebValue(host, 'open', open, onOpenChange, isBoolean)
  return (
    <loom-sdk-slots>
      <ui-dialog
        {...attributes}
        ref={host}
        data-slot="sheet"
        data-loom-slot="sheet"
        default-open={open ?? defaultOpen}
        modal={modal.toString()}
        close-on-outside-press={closeOnOutsidePress.toString()}
      >
        {children}
      </ui-dialog>
    </loom-sdk-slots>
  )
}
