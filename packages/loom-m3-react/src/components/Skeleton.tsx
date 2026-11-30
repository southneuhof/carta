import { type ReactNode } from 'react'
import type { SkeletonShape } from '@southneuhof/loom-m3-core'
import { type HTMLAttributes } from '../lib/parts'
export interface SkeletonProps extends HTMLAttributes<'div', 'shape' | 'children'> {
  shape?: SkeletonShape

  children?: ReactNode
}

export function Skeleton({ children, ...props }: SkeletonProps) {
  const { shape = 'md', ...attributes } = props
  return (
    <div {...attributes} data-slot="skeleton" data-shape={shape} aria-hidden="true">
      {children}
    </div>
  )
}
