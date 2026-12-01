import { useRef, type ReactNode } from 'react'
import '@southneuhof/loom-m3-web/styles.css'
import type { ActionSize, Orientation } from '@southneuhof/loom-m3-core'
import { type HTMLAttributes, type Style, useRipple, useWebParts } from '../lib/parts'
import { isNumberArray, type WebValueChangeHandler, useWebValue } from '../lib/use-web-value'

const isSliderValue = (value: unknown): value is number | number[] =>
  typeof value === 'number' || isNumberArray(value)

export interface SliderProps extends HTMLAttributes<
  'div',
  | 'min'
  | 'max'
  | 'step'
  | 'modelValue'
  | 'defaultValue'
  | 'onValueChange'
  | 'name'
  | 'disabled'
  | 'showStops'
  | 'showValueIndicator'
  | 'orientation'
  | 'size'
  | 'centered'
  | 'ariaLabel'
  | 'insetIcon'
> {
  min?: number
  max?: number
  step?: number
  modelValue?: number[]
  defaultValue?: number[]
  onValueChange?: WebValueChangeHandler<number[]>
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
async function register() {
  const { defineSdkSlots } = await import('@southneuhof/loom-m3-web/sdk-slots')
  defineSdkSlots()
  await import('@ui-sdk/web/slider')
  const { defineSliderDisplay } = await import('@southneuhof/loom-m3-web/slider-display')
  defineSliderDisplay()
}
export function Slider({ insetIcon, ...props }: SliderProps) {
  useRipple()
  useWebParts(register)
  const {
    min = 0,
    max = 100,
    step = 1,
    modelValue,
    defaultValue = [min],
    onValueChange,
    disabled,
    showStops,
    showValueIndicator = true,
    orientation = 'horizontal',
    size = 'xs',
    centered,
    ariaLabel,
    ...attributes
  } = props
  const host = useRef<HTMLElement>(null)
  const input = modelValue ?? defaultValue
  const values = (input.length ? input : [min]).map(value => Math.max(min, Math.min(max, value)))
  const sdkValue = modelValue === undefined ? undefined : values.length === 1 ? values[0] : values
  useWebValue(host, 'value', sdkValue, (value, event) => {
    onValueChange?.(Array.isArray(value) ? value : [value], event)
  }, isSliderValue)
  const centeredTrack = centered && values.length === 1
  const hasInsetIcon = Boolean(insetIcon)
  const steps = (max - min) / step
  const stops =
    showStops && steps > 0 && steps <= 25
      ? Array.from({ length: Math.floor(steps + 1e-10) + 1 }, (_, index): { value: number; style: Style } => ({
          value: min + index * step,
          style: { '--m3-slider-stop-position': Math.min(1, index / steps) },
        }))
      : []
  const start = values.length > 1 ? Math.min(...values) : min
  const end = Math.max(...values)
  const center = (min + max) / 2
  const activeStart = centeredTrack ? Math.min(center, end) : start
  const activeEnd = centeredTrack ? Math.max(center, end) : end
  const percent = (value: number) => (max > min ? ((value - min) / (max - min)) * 100 : 0)
  return (
    <loom-sdk-slots>
      <loom-slider-display>
        <ui-slider
          {...attributes}
          ref={host}
          data-slot="slider"
          min={min}
          max={max}
          step={step}
          default-value={values.join('/')}
          orientation={orientation}
          data-orientation={orientation}
          disabled={disabled}
          data-disabled={disabled ? '' : undefined}
          data-size={size}
          data-centered={centeredTrack ? '' : undefined}
        >
          <ui-slider-control as-child data-slot="slider-control">
            <div data-slot="slider-control">
              <ui-slider-track data-slot="slider-track">
                <ui-slider-indicator
                  data-slot={centeredTrack ? undefined : 'slider-range'}
                  data-loom-slot={centeredTrack ? undefined : 'slider-range'}
                  data-inset-icon={!centeredTrack && values.length === 1 && hasInsetIcon ? '' : undefined}
                  data-loom-slider-centered={centeredTrack ? '' : undefined}
                  style={
                    {
                      '--slider-indicator-start': `${percent(start)}%`,
                      '--slider-indicator-size': `${percent(end) - percent(start)}%`,
                    } as Style
                  }
                >
                  {centeredTrack ? (
                    <div data-slot="slider-range" />
                  ) : (
                    insetIcon && (
                      <span data-slot="slider-inset-icon" aria-hidden="true">
                        {insetIcon}
                      </span>
                    )
                  )}
                </ui-slider-indicator>
                {stops.map(({ value, style }) => (
                  <span
                    key={value}
                    data-slot="slider-stop"
                    data-value={value}
                    aria-hidden="true"
                    data-active={value >= activeStart && value <= activeEnd ? '' : undefined}
                    style={style}
                  />
                ))}
              </ui-slider-track>
              {values.map((value, index) => (
                <ui-slider-thumb
                  key={index}
                  data-slot="slider-thumb"
                  data-m3-slider-positioned=""
                  index={index}
                  aria-label={ariaLabel && values.length > 1 ? `${ariaLabel} ${index + 1}` : ariaLabel}
                  data-disabled={disabled ? '' : undefined}
                  style={{ '--slider-thumb-position': `${percent(value)}%` } as Style}
                >
                  {showValueIndicator && (
                    <span data-slot="slider-value-indicator" aria-hidden="true">
                      {value}
                    </span>
                  )}
                </ui-slider-thumb>
              ))}
            </div>
          </ui-slider-control>
        </ui-slider>
      </loom-slider-display>
    </loom-sdk-slots>
  )
}
