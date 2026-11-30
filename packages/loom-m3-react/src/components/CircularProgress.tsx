import { progressMax, progressValue } from '@southneuhof/loom-m3-core'
import { type HTMLAttributes, type Style } from '../lib/parts'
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
    ...attributes
  } = props
  const maximum = progressMax(max)
  const value = progressValue(input, maximum)
  const center = size / 2
  const radius = Math.max(0, (size - strokeWidth) / 2)
  const percent = value === null ? 30 : (value / maximum) * 100
  return (
    <svg
      {...attributes}
      role="progressbar"
      aria-label={ariaLabelAttribute ?? ariaLabel}
      aria-valuemin={0}
      aria-valuemax={maximum}
      aria-valuenow={value ?? undefined}
      data-slot="circular-progress"
      data-wavy={wavy ? '' : undefined}
      data-state={value === null ? 'indeterminate' : value === maximum ? 'complete' : 'loading'}
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      strokeWidth={strokeWidth}
      fill="none"
    >
      {wavy ? (
        <svg
          data-slot="circular-progress-wave-ring"
          viewBox="0 0 44 44"
          aria-hidden="true"
          style={{ '--m3-circular-progress-stroke': `${strokeWidth}px` } as Style}
        >
          {percent < 94 && (
            <circle
              data-slot="circular-progress-track"
              pathLength={100}
              strokeDasharray={percent ? `${94 - percent} 100` : undefined}
              strokeDashoffset={percent ? -(percent + 3) : undefined}
              vectorEffect="non-scaling-stroke"
            />
          )}
          {percent > 0 && (
            <path
              data-slot="circular-progress-indicator"
              pathLength={100}
              strokeDasharray={`${percent} 100`}
              vectorEffect="non-scaling-stroke"
            />
          )}
        </svg>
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
              strokeDasharray={value === null ? '30 70' : 100}
              strokeDashoffset={value === null ? 0 : 100 - percent}
            />
          )}
        </>
      )}
    </svg>
  )
}
