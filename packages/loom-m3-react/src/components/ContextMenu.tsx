import { type ComponentProps, type ReactNode } from 'react'
import '@southneuhof/loom-m3-web/styles.css'
import { Menu } from './Menu'
import { useWebParts } from '../lib/parts'
export interface ContextMenuProps extends ComponentProps<typeof Menu> {
  children?: ReactNode
}
async function register() {
  const { defineSdkSlots } = await import('@southneuhof/loom-m3-web/sdk-slots')
  defineSdkSlots()
}
export function ContextMenu({ children, ...props }: ContextMenuProps) {
  useWebParts(register)
  const { ...attributes } = props
  return (
    <loom-sdk-slots>
      <Menu {...attributes} data-slot="context-menu">
        {children}
      </Menu>
    </loom-sdk-slots>
  )
}
