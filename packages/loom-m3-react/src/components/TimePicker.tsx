import { Fragment, useId, useRef, type ReactNode } from 'react'
import type { Orientation, TimePickerMode } from '@southneuhof/loom-m3-core'
import './TimePicker.css'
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
  await import('@southneuhof/loom-m3-core/dom/time-picker.ts')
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
      data-loom-time-picker=""
    >
      <div data-time-native="" data-loom-time-picker="">
        <label htmlFor={id} data-loom-time-picker="">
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
          data-loom-time-picker=""
        />
      </div>
      <div data-slot="time-picker-content" data-time-enhanced="" hidden data-loom-time-picker="">
        <div data-slot="time-picker-controls" data-loom-time-picker="">
          <div data-slot="time-picker-pair" data-time-entry="" hidden data-loom-time-picker="">
            {parts.map((part, index) => (
              <Fragment key={part}>
                {index === 1 && (
                  <span data-slot="time-picker-separator" aria-hidden="true" data-loom-time-picker="">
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
                  data-loom-time-picker=""
                />
              </Fragment>
            ))}
          </div>
          {mode !== 'input' && (
            <div data-slot="time-picker-pair" data-time-visual="" hidden data-loom-time-picker="">
              {parts.map((part, index) => (
                <Fragment key={part}>
                  {index === 1 && (
                    <span data-slot="time-picker-separator" aria-hidden="true" data-loom-time-picker="">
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
                      data-loom-time-picker=""
                    />
                  ) : (
                    <div
                      data-slot="time-picker-wheel"
                      role="spinbutton"
                      aria-label={index ? 'Minute' : 'Hour'}
                      data-loom-time-picker=""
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
            data-loom-time-picker=""
          >
            <button
              type="button"
              data-slot="time-picker-period"
              disabled={disabled || attributes.readOnly}
              data-loom-time-picker=""
            />
            <button
              type="button"
              data-slot="time-picker-period"
              disabled={disabled || attributes.readOnly}
              data-loom-time-picker=""
            />
          </div>
        </div>
        {mode === 'dial' && (
          <div data-slot="time-picker-dial" role="slider" hidden data-loom-time-picker="">
            <div data-slot="time-picker-dial-hand" aria-hidden="true" data-loom-time-picker="">
              <span data-slot="time-picker-dial-center" data-loom-time-picker="" />
              <span data-slot="time-picker-dial-arm" data-loom-time-picker="" />
              <span data-slot="time-picker-dial-indicator" data-loom-time-picker="">
                <span data-slot="time-picker-dial-tick" data-loom-time-picker="" />
              </span>
              <span data-time-dial-labels="" data-loom-time-picker="" />
            </div>
          </div>
        )}
      </div>
      <p id={errorId} data-slot="time-picker-input-error" role="status" hidden data-loom-time-picker="" />
      {mode !== 'input' || Boolean(actions) ? (
        <div data-slot={Boolean(actions) ? 'time-picker-actions' : undefined} data-loom-time-picker="">
          {mode !== 'input' && (
            <button
              type="button"
              data-slot="time-picker-mode-toggle"
              disabled={disabled}
              hidden
              data-loom-time-picker=""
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
                data-loom-time-picker=""
              >
                <path
                  data-time-icon="keyboard"
                  d="M3 5h18v14H3zM7 9h.01M11 9h.01M15 9h.01M19 9h.01M7 12h.01M11 12h.01M15 12h.01M19 12h.01M8 16h8"
                  data-loom-time-picker=""
                />
                <path
                  data-time-icon="dial"
                  d="M12 7v5l3 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0"
                  data-loom-time-picker=""
                />
                <path
                  data-time-icon="scroll"
                  d="M6 8l3-3 3 3M9 5v14m3-3 3 3 3-3m-3 3V5"
                  data-loom-time-picker=""
                />
              </svg>
            </button>
          )}
          {actions}
        </div>
      ) : null}
    </loom-time-picker>
  )
}
