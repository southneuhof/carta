import { MenuSurface, type MenuContentProps } from './MenuContent'

export type ContextMenuContentProps = Omit<MenuContentProps, 'matchWidth'>

export function ContextMenuContent(props: ContextMenuContentProps) {
  return <MenuSurface data-slot="context-menu-content" side="right" align="start" {...props} trackWidth={false} />
}
