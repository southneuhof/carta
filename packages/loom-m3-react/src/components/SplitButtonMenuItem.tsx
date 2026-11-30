import { type ComponentProps, type ReactNode } from 'react'
import { MenuItem } from './MenuItem'
export type SplitButtonMenuItemProps = Omit<ComponentProps<typeof MenuItem>, 'data-slot'> & {
  leading?: ReactNode
  children?: ReactNode
  trailing?: ReactNode
}

export function SplitButtonMenuItem({ leading, children, trailing, ...props }: SplitButtonMenuItemProps) {
  return (
    <MenuItem {...props} data-slot="split-button-menu-item" leading={leading} trailing={trailing}>
      {children}
    </MenuItem>
  )
}
