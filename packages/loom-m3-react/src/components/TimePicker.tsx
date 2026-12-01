import { Fragment, useId, useRef, type ReactNode } from 'react'
import type { Orientation, TimePickerMode } from '@southneuhof/loom-m3-core'
import { IconButton } from './IconButton'
import '@southneuhof/loom-m3-web/styles.css'
import { type HTMLAttributes, useRipple, useWebParts } from '../lib/parts'
import { useNativeValues } from '../lib/use-web-value'
export interface TimePickerProps extends HTMLAttributes<
  'input',
  'modelValue' | 'defaultValue' | 'onValueChange' | 'disabled' | 'label' | 'locale' |
  'hourCycle' | 'mode' | 'orientation' | 'actions'
> {
  modelValue?: string | null
  defaultValue?: string
  onValueChange?: (value: string) => void
  disabled?: boolean
  label?: string
  locale?: string
  hourCycle?: 12 | 24
  mode?: TimePickerMode
  orientation?: Orientation

  actions?: ReactNode
}
async function register() {
  const { defineTimePicker } = await import('@southneuhof/loom-m3-web/time-picker')
  defineTimePicker()
}
export function TimePicker({ actions, ...props }: TimePickerProps) {
  const reactId = useId()
  useRipple()
  useWebParts(register)
  const {
    modelValue,
    defaultValue = '00:00',
    onValueChange,
    label = 'Time picker',
    locale,
    hourCycle,
    mode = 'dial',
    orientation = 'vertical',
    id = `m3-time-${reactId}`,
    className,
    value,
    disabled,
    ...attributes
  } = props
  const host = useRef<HTMLElement>(null)
  const controlled = modelValue === undefined ? (typeof value === 'string' ? value : undefined) : modelValue ?? ''
  const initial = controlled ?? defaultValue
  useNativeValues(host, '[data-time-native] input[type="time"]', controlled === undefined ? undefined : [controlled],
    ([field]) => {
      if (field?.validity.valid) onValueChange?.(field.value)
    })
  const step =
    attributes.step ??
    (initial.length < 8 ? undefined : initial.length === 8 ? 1 : 'any')
  const errorId = `${id}-error`
  const parts = ['hour', 'minute'] as const
  return (
    <loom-time-picker
      ref={host}
      className={className}
      lang={locale}
      role="group"
      aria-label={label}
      data-slot="time-picker"
      data-mode={mode}
      data-time-mode={mode}
      data-orientation={orientation}
      data-hour-cycle={hourCycle}
    >
      <div data-time-native="">
        <label htmlFor={id}>
          {label}
        </label>
        <input
          {...attributes}
          id={id}
          type="time"
          defaultValue={initial}
          step={step}
          disabled={disabled}
          data-slot="time-picker-hour-input"
        />
      </div>
      <div data-slot="time-picker-content" data-time-enhanced="" hidden>
        <div data-slot="time-picker-controls">
          <div data-slot="time-picker-pair" data-time-entry="" hidden>
            {parts.map((part, index) => (
              <Fragment key={part}>
                {index === 1 && (
                  <span data-slot="time-picker-separator" aria-hidden="true">
                    :
                  </span>
                )}
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={2}
                  autoComplete="off"
                  spellCheck="false"
                  data-slot={`time-picker-${part}-input`}
                  aria-label={index ? 'Minute' : 'Hour'}
                  aria-describedby={errorId}
                  aria-required={Boolean(attributes.required) || undefined}
                  form=""
                  disabled={disabled}
                  readOnly={attributes.readOnly}
                />
              </Fragment>
            ))}
          </div>
          {mode !== 'input' && (
            <div data-slot="time-picker-pair" data-time-visual="" hidden>
              {parts.map((part, index) => (
                <Fragment key={part}>
                  {index === 1 && (
                    <span data-slot="time-picker-separator" aria-hidden="true">
                      :
                    </span>
                  )}
                  {mode === 'dial' ? (
                    <button
                      type="button"
                      data-slot={`time-picker-${part}`}
                      aria-label={index ? 'Minute' : 'Hour'}
                      aria-pressed={index === 0}
                      disabled={disabled || attributes.readOnly}
                    />
                  ) : (
                    <div
                      data-slot="time-picker-wheel"
                      role="spinbutton"
                      aria-label={index ? 'Minute' : 'Hour'}
                    />
                  )}
                </Fragment>
              ))}
            </div>
          )}
          <div
            data-slot="time-picker-period-group"
            role="group"
            aria-label="Day period"
            hidden
          >
            <button
              type="button"
              data-slot="time-picker-period"
              disabled={disabled || attributes.readOnly}
            />
            <button
              type="button"
              data-slot="time-picker-period"
              disabled={disabled || attributes.readOnly}
            />
          </div>
        </div>
        {mode === 'dial' && (
          <div data-slot="time-picker-dial" role="slider" hidden>
            <div data-slot="time-picker-dial-hand" aria-hidden="true">
              <span data-slot="time-picker-dial-center" />
              <span data-slot="time-picker-dial-arm" />
              <span data-slot="time-picker-dial-indicator">
                <span data-slot="time-picker-dial-tick" />
              </span>
              <span data-time-dial-labels="" />
            </div>
          </div>
        )}
      </div>
      <p id={errorId} data-slot="time-picker-input-error" role="status" hidden />
      {mode !== 'input' || Boolean(actions) ? (
        <div data-slot={Boolean(actions) ? 'time-picker-actions' : undefined}>
          {mode !== 'input' && (
            <IconButton
              data-time-mode-toggle=""
              disabled={disabled}
              hidden
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path
                  data-time-icon="keyboard"
                  d="M3 5h18v14H3zM7 9h.01M11 9h.01M15 9h.01M19 9h.01M7 12h.01M11 12h.01M15 12h.01M19 12h.01M8 16h8"
                />
                <path
                  data-time-icon="dial"
                  d="M12 7v5l3 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0"
                />
                <path
                  data-time-icon="scroll"
                  d="M6 8l3-3 3 3M9 5v14m3-3 3 3 3-3m-3 3V5"
                />
              </svg>
            </IconButton>
          )}
          {actions}
        </div>
      ) : null}
    </loom-time-picker>
  )
}
