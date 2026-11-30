import type { LoadingIndicatorSize } from '@southneuhof/loom-m3-core'
import { type HTMLAttributes } from '../lib/parts'
export interface LoadingIndicatorProps extends HTMLAttributes<'div', 'size' | 'contained' | 'label'> {
  size?: LoadingIndicatorSize
  contained?: boolean
  label?: string
}

export function LoadingIndicator(props: LoadingIndicatorProps) {
  const { size = 'md', contained, label = 'Loading', 'aria-label': ariaLabel, ...attributes } = props
  return (
    <div
      {...attributes}
      role="progressbar"
      aria-label={ariaLabel ?? label}
      data-slot="loading-indicator"
      data-size={size}
      data-contained={contained ? '' : undefined}
    >
      <svg data-slot="loading-indicator-shape" viewBox="0 0 48 48" aria-hidden="true">
        <path d="M24 4C29 4 28 13 33 15C38 17 44 19 44 24C44 29 35 28 33 33C31 38 29 44 24 44C19 44 20 35 15 33C10 31 4 29 4 24C4 19 13 20 15 15C17 10 19 4 24 4Z" />
      </svg>
    </div>
  )
}
