import { useRef, type ReactNode } from 'react'
import { type HTMLAttributes, useWebParts } from '../lib/parts'
import { isBoolean, type WebValueChangeHandler, useWebValue } from '../lib/use-web-value'
export interface PopoverProps extends HTMLAttributes<'div', 'defaultOpen' | 'modal' | 'children'> {
  defaultOpen?: boolean
  open?: boolean
  onOpenChange?: WebValueChangeHandler<boolean>
  modal?: boolean

  children?: ReactNode
}
async function register() {
  await import('@ui-sdk/web/popover')
}
export function Popover({ children, ...props }: PopoverProps) {
  useWebParts(register)
  const { defaultOpen, open, onOpenChange, modal, ...attributes } = props
  const host = useRef<HTMLElement>(null)
  useWebValue(host, 'open', open, onOpenChange, isBoolean)
  return (
    <ui-popover {...attributes} ref={host} data-slot="popover" default-open={open ?? defaultOpen} modal={modal?.toString()}>
      {children}
    </ui-popover>
  )
}
