import { type ComponentProps, type ReactNode } from 'react'
import { MenuItem } from './MenuItem'
export type ContextMenuItemProps = Omit<ComponentProps<typeof MenuItem>, 'data-slot'> & {
  leading?: ReactNode
  children?: ReactNode
  trailing?: ReactNode
}

export function ContextMenuItem({ leading, children, trailing, ...props }: ContextMenuItemProps) {
  return (
    <MenuItem {...props} data-slot="context-menu-item" leading={leading} trailing={trailing}>
      {children}
    </MenuItem>
  )
}
