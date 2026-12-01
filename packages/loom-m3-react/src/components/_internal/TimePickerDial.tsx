import type { PointerEvent } from 'react'
import {
  dialGeometry, dialPointerValueInBounds, dialTicks, moveTimeChoice, timeNumberFormat, timePartLimits, type HourCycle, type TimePart,
} from '@southneuhof/loom-m3-core/time-picker'

interface TimePickerDialProps {
  part: TimePart
  value: number
  hourCycle: HourCycle
  locale: string
  disabled?: boolean
  onSelect: (value: number) => void
  onNext: () => void
}

export function TimePickerDial({ part, value, hourCycle, locale, disabled, onSelect, onNext }: TimePickerDialProps) {
  const hour = part === 'hour'
  const limits = timePartLimits(part, hourCycle)
  const number = timeNumberFormat(locale, hour && hourCycle === 12 ? 1 : 2)
  const labels = dialTicks(part, hourCycle)
  const hand = dialGeometry(value, part, hourCycle)

  function readPointer(event: PointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect()
    const { clientX, clientY } = event
    const next = dialPointerValueInBounds({ clientX, clientY, bounds, part, cycle: hourCycle })
    if (next === undefined) return false
    onSelect(next)
    return true
  }

  return (
    <div role="slider" data-slot="time-picker-dial" data-part={part} tabIndex={disabled ? -1 : 0}
      aria-label={hour ? 'Clock hours' : 'Clock minutes'} aria-valuemin={limits[0]} aria-valuemax={limits[1]}
      aria-valuenow={value} aria-valuetext={timeNumberFormat(locale, 1).format(value)} aria-disabled={disabled || undefined}
      onPointerDown={event => {
        if (disabled || event.button !== 0) return
        event.currentTarget.focus({ preventScroll: true })
        event.currentTarget.setPointerCapture(event.pointerId)
        readPointer(event)
      }} onPointerMove={event => {
        if (!disabled && event.currentTarget.hasPointerCapture(event.pointerId)) readPointer(event)
      }} onPointerUp={event => {
        if (!disabled && event.currentTarget.hasPointerCapture(event.pointerId) && readPointer(event) && hour) onNext()
      }} onKeyDown={event => {
        if (disabled) return
        const next = moveTimeChoice(event.key, value, limits, true)
        if (next !== undefined) onSelect(next)
        else if (event.key === 'Enter' || event.key === ' ') {
          if (hour) onNext()
        } else return
        event.preventDefault()
      }}>
      <div data-slot="time-picker-dial-hand" aria-hidden="true">
        <span data-slot="time-picker-dial-center" />
        <span data-slot="time-picker-dial-arm" style={{ height: `${hand.radius}%`, transform: `rotate(${hand.angle}rad)` }} />
        <span data-slot="time-picker-dial-indicator" style={{ left: hand.left, top: hand.top }}>
          {!labels.includes(value) && <span data-slot="time-picker-dial-tick" />}
        </span>
        {labels.map(label => {
          const { left, top } = dialGeometry(label, part, hourCycle)
          return <span key={label} data-slot="time-picker-dial-label" data-selected={label === value || undefined}
            style={{ left, top }}>{number.format(label)}</span>
        })}
      </div>
    </div>
  )
}
