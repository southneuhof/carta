import type { ComponentProps } from 'react'
import { Button } from './Button'
import type { HTMLAttributes } from '../lib/parts'

export function PopoverAnchor(props: HTMLAttributes<'div'>) {
  return <ui-popover-anchor {...props} data-slot="popover-anchor" />
}

export type PopoverCloseProps = Omit<ComponentProps<typeof Button>, 'as' | 'href'>

export function PopoverClose({ variant = 'text', ...props }: PopoverCloseProps) {
  return <ui-popover-close><Button {...props} variant={variant} /></ui-popover-close>
}
