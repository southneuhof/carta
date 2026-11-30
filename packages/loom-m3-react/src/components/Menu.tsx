import { useRef, type ReactNode } from 'react'
import { type HTMLAttributes, useWebParts } from '../lib/parts'
import { isBoolean, type WebValueChangeHandler, useWebValue } from '../lib/use-web-value'
export interface MenuProps extends HTMLAttributes<
  'div',
  'defaultOpen' | 'open' | 'modal' | 'data-slot' | 'loop' | 'children'
> {
  defaultOpen?: boolean
  open?: boolean
  onOpenChange?: WebValueChangeHandler<boolean>
  modal?: boolean
  'data-slot'?: string
  loop?: boolean

  children?: ReactNode
}
async function register() {
  await import('@ui-sdk/web/menu')
}
export function Menu({ children, ...props }: MenuProps) {
  useWebParts(register)
  const { defaultOpen, open, onOpenChange, modal, loop, 'data-slot': dataSlot = 'menu', ...attributes } = props
  const host = useRef<HTMLElement>(null)
  useWebValue(host, 'open', open, onOpenChange, isBoolean)
  return (
    <ui-menu
      {...attributes}
      ref={host}
      data-slot={dataSlot}
      data-loom-slot={dataSlot === 'menu' ? undefined : dataSlot}
      default-open={open ?? defaultOpen}
      modal={modal?.toString()}
      loop={loop?.toString()}
    >
      {children}
    </ui-menu>
  )
}
