import { type ComponentProps, type ReactNode } from 'react'
import { MenuSubTrigger } from './MenuSubTrigger'
export type ContextMenuSubTriggerProps = Omit<ComponentProps<typeof MenuSubTrigger>, 'data-slot'> & {
  leading?: ReactNode
  children?: ReactNode
  trailing?: ReactNode
}

export function ContextMenuSubTrigger({ leading, children, trailing, ...props }: ContextMenuSubTriggerProps) {
  return (
    <MenuSubTrigger {...props} data-slot="context-menu-sub-trigger" leading={leading} trailing={trailing}>
      {children}
    </MenuSubTrigger>
  )
}
