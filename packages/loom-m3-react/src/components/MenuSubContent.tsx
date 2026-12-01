import { MenuSurface, type MenuContentProps } from './MenuContent'

export type MenuSubContentProps = Omit<MenuContentProps, 'matchWidth'>

export function MenuSubContent(props: MenuSubContentProps) {
  return <MenuSurface data-slot="menu-sub-content" {...props} sub />
}
