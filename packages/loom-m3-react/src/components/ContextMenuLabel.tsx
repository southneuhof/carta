import { MenuLabel, type MenuLabelProps } from './MenuLabel'

export type ContextMenuLabelProps = MenuLabelProps

export function ContextMenuLabel(props: ContextMenuLabelProps) {
  return <MenuLabel {...props} data-slot="context-menu-label" />
}
