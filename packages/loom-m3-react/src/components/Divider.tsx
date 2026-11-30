import type { DividerInset, Orientation } from '@southneuhof/loom-m3-core'
import { type HTMLAttributes } from '../lib/parts'
export interface DividerProps extends HTMLAttributes<'hr', 'orientation' | 'inset' | 'decorative'> {
  orientation?: Orientation
  inset?: DividerInset
  decorative?: boolean
}

export function Divider(props: DividerProps) {
  const { orientation = 'horizontal', inset = 'none', decorative = true, ...attributes } = props
  const Tag = orientation === 'horizontal' ? 'hr' : 'span'
  return (
    <Tag
      {...attributes}
      role={decorative ? 'presentation' : 'separator'}
      aria-orientation={decorative ? undefined : orientation}
      data-slot="divider"
      data-orientation={orientation}
      data-inset={inset}
    />
  )
}
