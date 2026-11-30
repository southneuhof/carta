import { useId } from 'react'
import { progressMax, progressValue } from '@southneuhof/loom-m3-core'
import { type HTMLAttributes, type Style } from '../lib/parts'
export interface LinearProgressProps extends HTMLAttributes<'div', 'value' | 'max' | 'wavy' | 'ariaLabel'> {
  value?: number | null
  max?: number
  wavy?: boolean
  ariaLabel?: string
}

export function LinearProgress(props: LinearProgressProps) {
  const reactId = useId()
  const {
    value: input = null,
    max = 100,
    wavy,
    ariaLabel = 'Progress',
    'aria-label': ariaLabelAttribute,
    ...attributes
  } = props
  const maximum = progressMax(max)
  const value = progressValue(input, maximum)
  const percent = ((value ?? 0) / maximum) * 100
  const trackStart = percent > 0 ? `min(100%, calc(${percent}% + 4px))` : '0px'
  const waveId = wavy ? `m3-progress-wave-${reactId}` : undefined
  return (
    <div
      {...attributes}
      role="progressbar"
      aria-label={ariaLabelAttribute ?? ariaLabel}
      aria-valuemin={0}
      aria-valuemax={maximum}
      aria-valuenow={value ?? undefined}
      data-slot="linear-progress"
      data-state={value === null ? 'indeterminate' : value === maximum ? 'complete' : 'loading'}
      data-wavy={wavy ? '' : undefined}
    >
      <span data-slot="linear-progress-track" style={{ '--m3-progress-track-start': trackStart } as Style} />
      <span data-slot="linear-progress-indicator" style={{ '--m3-progress-width': `${percent}%` } as Style}>
        {waveId && (
          <svg data-slot="linear-progress-wave" aria-hidden="true">
            <defs>
              <pattern id={waveId} width="24" height="10" patternUnits="userSpaceOnUse">
                <path d="M0 5C4 1 8 1 12 5S20 9 24 5" fill="none" stroke="currentColor" strokeWidth="3" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill={`url(#${waveId})`} />
          </svg>
        )}
      </span>
      {value !== null && <span data-slot="linear-progress-stop" />}
    </div>
  )
}
