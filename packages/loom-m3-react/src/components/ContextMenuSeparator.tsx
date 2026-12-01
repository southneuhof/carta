import { MenuSeparator, type MenuSeparatorProps } from './MenuSeparator'

export type ContextMenuSeparatorProps = MenuSeparatorProps

export function ContextMenuSeparator(props: ContextMenuSeparatorProps) {
  return <MenuSeparator {...props} data-slot="context-menu-separator" />
}
