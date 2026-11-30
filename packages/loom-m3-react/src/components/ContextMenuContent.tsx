import { type ComponentProps, type ReactNode } from 'react'
import { MenuContent } from './MenuContent'
export type ContextMenuContentProps = Omit<ComponentProps<typeof MenuContent>, 'sub' | 'data-slot'> & {
  children?: ReactNode
}

export function ContextMenuContent({ children, ...props }: ContextMenuContentProps) {
  return (
    <MenuContent side="right" align="start" sideOffset={2} {...props} data-slot="context-menu-content">
      {children}
    </MenuContent>
  )
}
