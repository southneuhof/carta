import { type HTMLAttributes } from '../lib/parts'
export interface MenuSeparatorProps extends HTMLAttributes<'div'> {}

export function MenuSeparator(props: MenuSeparatorProps) {
  const { ...attributes } = props
  return <ui-menu-separator {...attributes} data-slot="menu-separator" />
}
