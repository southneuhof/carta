import { type ReactNode } from 'react'
import { type HTMLAttributes } from '../lib/parts'
export interface MenuSubProps extends HTMLAttributes<
  'div',
  'open' | 'defaultOpen' | 'delay' | 'loop' | 'children'
> {
  open?: boolean
  defaultOpen?: boolean
  delay?: number
  loop?: boolean

  children?: ReactNode
}

export function MenuSub({ children, ...props }: MenuSubProps) {
  const { open, defaultOpen, loop, ...attributes } = props
  return (
    <ui-menu-sub {...attributes} data-loom-menu-sub="" default-open={open ?? defaultOpen} loop={loop?.toString()}>
      {children}
    </ui-menu-sub>
  )
}
