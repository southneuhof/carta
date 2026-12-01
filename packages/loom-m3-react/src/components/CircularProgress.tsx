import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { bindCircularProgress, circularProgress, circularWave } from '@southneuhof/loom-m3-core'
import type { HTMLAttributes } from '../lib/attributes'
import { useBinding } from '../lib/useBinding'
export interface CircularProgressProps extends HTMLAttributes<
  'svg',
  'value' | 'max' | 'size' | 'strokeWidth' | 'wavy' | 'ariaLabel'
> {
  value?: number | null
  max?: number
  size?: number
  strokeWidth?: number
  wavy?: boolean
  ariaLabel?: string
}

export function CircularProgress(props: CircularProgressProps) {
  const {
    value: input = null,
    max = 100,
    size = 48,
    strokeWidth = 4,
    wavy,
    ariaLabel = 'Progress',
    'aria-label': ariaLabelAttribute,
    style: customStyle,
    ...attributes
  } = props
  const { maximum, value, state, center, radius, percent, indicatorDash, indicatorOffset } = circularProgress(input, max, size, strokeWidth)
  const wave = wavy ? circularWave(size, strokeWidth)(percent) : undefined
  const binding = useBinding(bindCircularProgress)
  return (
    <svg
      {...attributes}
      className={cn(attributes.className)}
      role="progressbar"
      aria-label={ariaLabelAttribute ?? ariaLabel}
      aria-valuemin={0}
      aria-valuemax={maximum}
      aria-valuenow={value ?? undefined}
      data-slot="circular-progress"
      data-wavy={wavy || undefined}
      data-state={state}
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      strokeWidth={strokeWidth}
      fill="none"
      style={customStyle}
      ref={wavy ? binding : undefined}
    >
      {wave ? (
        <g data-slot="circular-progress-wave-ring" aria-hidden="true">
          <path data-slot="circular-progress-track" d={wave.track} />
          <path data-slot="circular-progress-indicator" d={wave.indicator} />
        </g>
      ) : (
        <>
          <circle data-slot="circular-progress-track" cx={center} cy={center} r={radius} />
          {value !== 0 && (
            <circle
              data-slot="circular-progress-indicator"
              cx={center}
              cy={center}
              r={radius}
              pathLength={100}
              strokeDasharray={indicatorDash}
              strokeDashoffset={indicatorOffset}
              strokeLinecap="round"
            />
          )}
        </>
      )}
    </svg>
  )
}
