import { MenuGroup, type MenuGroupProps } from './MenuGroup'

export type ContextMenuGroupProps = MenuGroupProps

export function ContextMenuGroup(props: ContextMenuGroupProps) {
  return <MenuGroup {...props} data-slot="context-menu-group" />
}
