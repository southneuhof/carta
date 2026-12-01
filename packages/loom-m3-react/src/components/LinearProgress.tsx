import { linearWave } from '@southneuhof/loom-m3-core/icons'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { useId } from 'react'
import { progress } from '@southneuhof/loom-m3-core'
import { type HTMLAttributes, type Style } from '../lib/attributes'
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
      className={cn(attributes.className)}
      role="progressbar"
      aria-label={ariaLabelAttribute ?? ariaLabel}
      aria-valuemin={0}
      aria-valuemax={maximum}
      aria-valuenow={value ?? undefined}
      data-slot="linear-progress"
      data-state={state}
      data-value={value ?? undefined}
      data-max={maximum}
      data-wavy={wavy}
      style={style}
    >
      <span data-slot="linear-progress-track" />
      <div data-slot="linear-progress-indicator" data-state={state} data-value={value ?? undefined} data-max={maximum}>
        {waveId && (
          <svg data-slot="linear-progress-wave" aria-hidden="true">
            <defs>
              <pattern id={waveId} {...linearWave.pattern}>
                <path d={linearWave.path.d} fill={linearWave.path.fill} stroke={linearWave.path.stroke} strokeWidth={linearWave.path['stroke-width']} />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill={`url(#${waveId})`} />
          </svg>
        )}
      </div>
      {value !== null && <span data-slot="linear-progress-stop" />}
    </div>
  )
}
