import { type ComponentProps, type ReactNode } from 'react'
import '@southneuhof/loom-m3-core/styles/sdk-slots.css'
import { Menu } from './Menu'
import { useWebParts } from '../lib/parts'
export interface ContextMenuProps extends ComponentProps<typeof Menu> {
  children?: ReactNode
}
async function register() {
  await import('@southneuhof/loom-m3-core/dom/sdk-slots.ts')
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
