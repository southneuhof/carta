import { type HTMLAttributes } from '../lib/parts'
export interface ContextMenuSeparatorProps extends HTMLAttributes<'div'> {}

export function ContextMenuSeparator(props: ContextMenuSeparatorProps) {
  const { ...attributes } = props
  return (
    <ui-menu-separator
      {...attributes}
      data-slot="context-menu-separator"
      data-loom-slot="context-menu-separator"
    />
  )
}
