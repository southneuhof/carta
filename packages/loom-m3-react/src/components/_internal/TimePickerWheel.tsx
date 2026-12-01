import { useLayoutEffect, useRef } from 'react'
import { moveTimeChoice, timeNumberFormat, wheelIndex, wheelOptions } from '@southneuhof/loom-m3-core/time-picker'

interface TimePickerWheelProps {
  label: string
  min: number
  max: number
  value: number
  locale: string
  disabled?: boolean
  onValueChange: (value: number) => void
}

function stepSize(wheel: HTMLElement) {
  return wheel.firstElementChild?.getBoundingClientRect().height ?? 0
}

export function TimePickerWheel({ label, min, max, value, locale, disabled, onValueChange }: TimePickerWheelProps) {
  const wheel = useRef<HTMLDivElement>(null)
  const number = timeNumberFormat(locale)
  const choices = wheelOptions([min, max])
  const count = choices.length

  useLayoutEffect(() => {
    const element = wheel.current
    if (!element) return
    const step = stepSize(element)
    if (wheelIndex(element.scrollTop, step, count) !== value - min) element.scrollTop = (value - min) * step
  }, [value, min, count])

  return (
    <div ref={wheel} role="spinbutton" data-slot="time-picker-wheel" tabIndex={disabled ? -1 : 0}
      aria-label={label} aria-valuemin={min} aria-valuemax={max} aria-valuenow={value}
      aria-valuetext={number.format(value)} aria-disabled={disabled || undefined}
      onScroll={event => {
        if (!disabled) onValueChange(min + wheelIndex(event.currentTarget.scrollTop, stepSize(event.currentTarget), count))
      }} onKeyDown={event => {
        if (disabled) return
        const next = moveTimeChoice(event.key, value, [min, max])
        if (next === undefined) return
        event.preventDefault()
        onValueChange(next)
      }}>
      {choices.map(candidate => <div key={candidate} aria-hidden="true" data-slot="time-picker-wheel-option"
        aria-selected={candidate === value} onClick={() => { if (!disabled) onValueChange(candidate) }}>{number.format(candidate)}</div>)}
    </div>
  )
}
