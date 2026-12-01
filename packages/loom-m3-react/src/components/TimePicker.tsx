import { Fragment, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type { Orientation, TimePickerMode } from '@southneuhof/loom-m3-core'
import { timePickerMode } from '@southneuhof/loom-m3-core/icons'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import {
  displayHour, formatTime, formatTimePickerEntry, padTimePart, parseTime, readTimePickerEntry, resolveHourCycle, resolveTimeLocale, storedHour,
  timeDigitNormalizer, timeNumberFormat, timePartLimits, timeParts, timePeriodLabels, type ClockTime, type HourCycle, type TimePart,
} from '@southneuhof/loom-m3-core/time-picker'
import { Button } from '@ui-sdk/react/button'
import type { HTMLAttributes } from '../lib/attributes'
import { useRipple } from '../lib/useRipple'
import { useValue } from '../lib/useValue'
import { IconButton } from './IconButton'
import { TimePickerDial } from './_internal/TimePickerDial'
import { TimePickerWheel } from './_internal/TimePickerWheel'

export interface TimePickerProps extends HTMLAttributes<'div', 'defaultValue'> {
  modelValue?: string | null
  defaultValue?: string
  onValueChange?: (value: string) => void
  disabled?: boolean
  label?: string
  name?: string
  form?: string
  locale?: string
  hourCycle?: HourCycle
  mode?: TimePickerMode
  defaultMode?: TimePickerMode
  onModeChange?: (mode: TimePickerMode) => void
  onValidChange?: (valid: boolean) => void
  orientation?: Orientation
  actions?: ReactNode
}

export function TimePicker({
  modelValue, defaultValue = '00:00', onValueChange, label = 'Time picker', locale: requestedLocale, hourCycle,
  mode: controlledMode, defaultMode = 'dial', onModeChange, onValidChange, orientation = 'vertical', actions,
  disabled, className, name, form, ...props
}: TimePickerProps) {
  const [value, setValue] = useValue<string | null>(modelValue, defaultValue, next => { if (next !== null) onValueChange?.(next) })
  const [mode, setMode] = useValue(controlledMode, defaultMode, onModeChange)
  const [part, setPart] = useState<TimePart>('hour')
  const [visualMode, setVisualMode] = useState<Exclude<TimePickerMode, 'input'> | undefined>(() => mode === 'input' ? undefined : mode)
  const locale = resolveTimeLocale(requestedLocale)
  const cycle = resolveHourCycle(locale, hourCycle)
  const time = parseTime(value ?? undefined)
  const [entry, setEntry] = useState(() => formatTimePickerEntry(time, cycle))
  const previous = useRef({ mode, cycle })
  const selectOnInput = useRef(false)
  const hourInput = useRef<HTMLInputElement>(null)
  const uid = useId()
  const errorId = `time-picker-${uid}-error`
  const [minimumHour, maximumHour] = timePartLimits('hour', cycle)
  const [minimumMinute, maximumMinute] = timePartLimits('minute', cycle)
  const field = readTimePickerEntry(entry, cycle, time)
  const { hour: entryHour, minute: entryMinute, validHour, validMinute } = field
  const valid = mode !== 'input' || field.time !== undefined
  const hour = displayHour(time.hour, cycle)
  const pm = mode === 'input' ? entry.pm : time.hour >= 12
  const number = timeNumberFormat(locale)
  useRipple()

  useLayoutEffect(() => {
    const before = previous.current
    previous.current = { mode, cycle }
    if (mode !== 'input') setVisualMode(mode)
    if (mode === 'dial' && before.mode !== mode) setPart('hour')
    const next = parseTime(value ?? undefined)
    if (!(before.mode === 'input' && mode === 'input' && before.cycle === cycle && field.time &&
      formatTime(field.time) === formatTime(next))) {
      setEntry(formatTimePickerEntry(next, cycle))
    }
    if (mode === 'input' && selectOnInput.current) {
      selectOnInput.current = false
      hourInput.current?.focus()
      hourInput.current?.select()
    }
  }, [value, mode, cycle])

  useEffect(() => { onValidChange?.(valid) }, [valid, onValidChange])

  function update(change: Partial<ClockTime>) {
    setValue(formatTime({ ...time, ...change }))
  }

  function publish(next: typeof entry) {
    setEntry(next)
    const { time: candidate } = readTimePickerEntry(next, cycle, time)
    if (candidate) setValue(formatTime(candidate))
  }

  function selectHour(next: number) {
    update({ hour: storedHour(next, cycle, time.hour >= 12) })
  }

  const separator = <span data-slot="time-picker-separator" aria-hidden="true">:</span>
  const canToggle = mode !== 'input' || visualMode !== undefined
  const toggleLabel = mode !== 'input' ? 'Switch to keyboard input'
    : visualMode === 'scroll' ? 'Switch to scroll picker' : 'Switch to clock dial'
  const { 'stroke-width': strokeWidth, 'stroke-linecap': strokeLinecap, 'stroke-linejoin': strokeLinejoin, ...modeSvg } = timePickerMode.svg

  return (
    <div {...props} data-slot="time-picker" data-hour-cycle={cycle} data-mode={mode} data-orientation={orientation}
      role="group" aria-label={props['aria-label'] ?? label} className={cn(className)}>
      {name && <input type="hidden" name={name} form={form} value={value ?? ''} disabled={disabled} />}
      <div data-slot="time-picker-content">
        <div data-slot="time-picker-controls">
          {mode === 'scroll' ? (
            <div data-slot="time-picker-pair">
              <TimePickerWheel label="Hour" min={minimumHour} max={maximumHour} value={hour} locale={locale}
                disabled={disabled} onValueChange={selectHour} />
              {separator}
              <TimePickerWheel label="Minute" min={minimumMinute} max={maximumMinute} value={time.minute} locale={locale}
                disabled={disabled} onValueChange={minute => update({ minute })} />
            </div>
          ) : mode === 'input' ? (
            <div data-slot="time-picker-pair">
              {timeParts.map(field => {
                const hours = field === 'hour'
                const allowed = hours ? validHour : validMinute
                return <Fragment key={field}>
                  {!hours && separator}
                  <input ref={hours ? hourInput : undefined} type="text" inputMode="numeric" maxLength={2} autoComplete="off"
                    spellCheck={false} data-slot={`time-picker-${field}-input`} aria-label={hours ? 'Hour' : 'Minute'}
                    value={entry[field]} disabled={disabled} aria-invalid={!allowed || undefined} aria-describedby={allowed ? undefined : errorId}
                    onChange={event => publish({ ...entry, [field]: timeDigitNormalizer(locale)(event.currentTarget.value) })}
                    onBlur={() => { if (allowed) setEntry({ ...entry, [field]: padTimePart(hours ? entryHour : entryMinute) }) }} />
                </Fragment>
              })}
            </div>
          ) : (
            <div data-slot="time-picker-pair" role="group" aria-label="Dial selection">
              {timeParts.map(field => {
                const hours = field === 'hour'
                return <Fragment key={field}>
                  {!hours && separator}
                  <Button type="button" disabled={disabled} aria-pressed={part === field} data-slot={`time-picker-${field}`}
                    onClick={() => setPart(field)}>
                    <span className="sr-only">{hours ? 'Hour ' : 'Minute '}</span>{number.format(hours ? hour : time.minute)}
                  </Button>
                </Fragment>
              })}
            </div>
          )}
          {cycle === 12 && <div role="group" data-slot="time-picker-period-group" aria-label="Day period">
            {timePeriodLabels(locale).map((period, index) => <Button key={index} type="button" disabled={disabled}
              aria-pressed={pm === Boolean(index)} data-slot="time-picker-period" onClick={() => {
                if (mode === 'input') publish({ ...entry, pm: Boolean(index) })
                else update({ hour: storedHour(time.hour, cycle, Boolean(index)) })
              }}>{period}</Button>)}
          </div>}
        </div>
        {mode === 'dial' && <TimePickerDial part={part} value={part === 'hour' ? hour : time.minute} hourCycle={cycle}
          locale={locale} disabled={disabled} onNext={() => setPart('minute')}
          onSelect={part === 'hour' ? selectHour : minute => update({ minute })} />}
      </div>
      {!valid && <p id={errorId} data-slot="time-picker-input-error" role="status">
        {!validHour ? `Enter an hour from ${minimumHour} to ${maximumHour}.` : 'Enter a minute from 0 to 59.'}
      </p>}
      {(canToggle || actions != null) && <div data-slot={actions != null ? 'time-picker-actions' : undefined}>
        {canToggle && <IconButton variant="standard" data-time-mode-toggle="" disabled={disabled} aria-label={toggleLabel}
          onClick={() => {
            if (mode === 'input') {
              if (visualMode) setMode(visualMode)
            }
            else {
              selectOnInput.current = true
              setMode('input')
            }
          }}>
          <svg {...modeSvg} strokeWidth={strokeWidth} strokeLinecap={strokeLinecap} strokeLinejoin={strokeLinejoin}
            width="24" height="24" aria-hidden="true" data-mode={mode} data-visual-mode={visualMode}>
            <path data-time-icon="keyboard" {...timePickerMode.paths.keyboard} />
            <path data-time-icon="dial" {...timePickerMode.paths.dial} />
            <path data-time-icon="scroll" {...timePickerMode.paths.scroll} />
          </svg>
        </IconButton>}
        {actions}
      </div>}
    </div>
  )
}
