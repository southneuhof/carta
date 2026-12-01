import { useId } from 'react'
import { progress } from '@southneuhof/loom-m3-core'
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
    style: customStyle,
    ...attributes
  } = props
  const { maximum, value, percent, state } = progress(input, max)
  const style: Style = { ...customStyle, '--m3-progress-width': `${percent ?? 0}%` }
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
      data-state={state}
      data-value={value ?? undefined}
      data-wavy={wavy ? '' : undefined}
      style={style}
    >
      <span data-slot="linear-progress-track" />
      <span data-slot="linear-progress-indicator">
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
