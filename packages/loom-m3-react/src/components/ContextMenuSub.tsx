import { type ComponentProps, type ReactNode } from 'react'
import { MenuSub } from './MenuSub'
export type ContextMenuSubProps = ComponentProps<typeof MenuSub> & {
  children?: ReactNode
}

export function ContextMenuSub({ children, ...props }: ContextMenuSubProps) {
  return <MenuSub {...props}>{children}</MenuSub>
}
