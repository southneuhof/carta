import type { ReactNode } from 'react'
import type { ActionSize, Orientation } from '@southneuhof/loom-m3-core'
import { resolveSliderGeometry, sliderThumbLabel } from '@southneuhof/loom-m3-core/math/slider'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { mergeProps } from '@ui-sdk/react/primitive'
import { Slider as SdkSlider, SliderControl, SliderIndicator, SliderThumb, SliderTrack, type SliderOptions } from '@ui-sdk/react/slider'
import type { HTMLAttributes, Style } from '../lib/attributes'
import { useRipple } from '../lib/useRipple'
import { useValue } from '../lib/useValue'

export interface SliderProps extends HTMLAttributes<'div', 'defaultValue' | 'onChange' | 'onSelect'> {
  min?: number
  max?: number
  step?: number
  modelValue?: number[]
  defaultValue?: number[]
  onValueChange?: SliderOptions<number[]>['onValueChange']
  name?: string
  disabled?: boolean
  showStops?: boolean
  showValueIndicator?: boolean
  orientation?: Orientation
  size?: ActionSize
  centered?: boolean
  ariaLabel?: string
  insetIcon?: ReactNode
}

export function Slider({
  insetIcon, min = 0, max = 100, step = 1, modelValue, defaultValue, onValueChange, disabled,
  showStops, showValueIndicator = true, orientation = 'horizontal', size = 'xs', centered, ariaLabel, className,
  ...props
}: SliderProps) {
  useRipple()
  const [value, setValue] = useValue(modelValue, defaultValue)
  const geometry = resolveSliderGeometry({ min, max, step, values: value, centered, showStops })
  const { values, centeredTrack } = geometry
  const centeredStyle: Style = {
    '--m3-slider-active-start': `${geometry.activeStart}%`,
    '--m3-slider-active-size': `${geometry.activeSize}%`,
  }

  return (
    <SdkSlider
      {...props}
      value={values}
      onValueChange={(next, details) => {
        onValueChange?.(next, details)
        if (!details.canceled) setValue(next)
      }}
      min={min}
      max={max}
      step={step}
      disabled={disabled}
      orientation={orientation}
      data-slot="slider"
      data-size={size}
      data-centered={centeredTrack || undefined}
      className={cn(className)}
      render={root => (
        <SliderControl render={control => <div {...mergeProps(control, root)} />} />
      )}
    >
      <SliderTrack data-slot="slider-track">
        <SliderIndicator
          render={bindings => (
            <div
              {...bindings}
              data-slot="slider-range"
              data-inset-icon={!centeredTrack && values.length === 1 && insetIcon != null ? '' : undefined}
              style={centeredTrack ? centeredStyle : bindings.style}
            >
              {insetIcon != null && <span data-slot="slider-inset-icon" aria-hidden="true">{insetIcon}</span>}
            </div>
          )}
        />
        {geometry.stops.map(stop => {
          const style: Style = { '--m3-slider-stop-position': stop.position }
          return <span key={stop.value} data-slot="slider-stop" aria-hidden="true"
            data-active={geometry.isStopActive(stop.value) || undefined} style={style} />
        })}
      </SliderTrack>
      {values.map((_, index) => (
        <SliderThumb key={index} index={index} data-slot="slider-thumb" aria-label={sliderThumbLabel(ariaLabel, values.length, index)}>
          {state => showValueIndicator && <span data-slot="slider-value-indicator" aria-hidden="true">{state.thumbValue}</span>}
        </SliderThumb>
      ))}
    </SdkSlider>
  )
}
