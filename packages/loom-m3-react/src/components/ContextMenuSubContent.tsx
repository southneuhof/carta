import { type ComponentProps, type ReactNode } from 'react'
import { MenuSubContent } from './MenuSubContent'
export type ContextMenuSubContentProps = Omit<ComponentProps<typeof MenuSubContent>, 'data-slot'> & {
  children?: ReactNode
}

export function ContextMenuSubContent({ children, ...props }: ContextMenuSubContentProps) {
  return (
    <MenuSubContent {...props} data-slot="context-menu-sub-content">
      {children}
    </MenuSubContent>
  )
}
