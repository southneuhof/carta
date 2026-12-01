import { bindOffscreenPause } from '@southneuhof/loom-m3-core/dom/offscreen-pause'
import { loadingIndicator } from '@southneuhof/loom-m3-core/icons'
import { Icon } from '../lib/CloseIcon'
import { useBinding } from '../lib/useBinding'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import type { LoadingIndicatorSize } from '@southneuhof/loom-m3-core'
import { type HTMLAttributes } from '../lib/attributes'
export interface LoadingIndicatorProps extends HTMLAttributes<'div', 'size' | 'contained' | 'label'> {
  size?: LoadingIndicatorSize
  contained?: boolean
  label?: string
}

export function LoadingIndicator(props: LoadingIndicatorProps) {
  const { size = 'md', contained, label = 'Loading', 'aria-label': ariaLabel, ...attributes } = props
  const bind = useBinding(bindOffscreenPause)
  return (
    <div
      {...attributes}
      className={cn(attributes.className)}
      ref={bind}
      role="progressbar"
      aria-label={ariaLabel ?? label}
      data-slot="loading-indicator"
      data-size={size}
      data-contained={contained}
    >
      <Icon icon={loadingIndicator} data-slot="loading-indicator-shape" aria-hidden="true" />
    </div>
  )
}
