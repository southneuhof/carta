import { useId, useRef, type ReactNode } from 'react'
import type { DateSelection } from '@southneuhof/loom-m3-core'
import type { DatePickerProps } from './DatePicker'
import { DatePickerCalendar } from './DatePickerCalendar'
import { CalendarIcon } from './CalendarIcon'
import './DatePickerControl.css'
import { useRipple, useWebParts } from '../lib/parts'
import { useNativeValues } from '../lib/use-web-value'

type Dates = string | [string, string] | null

export interface DatePickerControlProps extends Omit<DatePickerProps, 'modelValue' | 'defaultValue' | 'onValueChange'> {
  modelValue?: Dates
  defaultValue?: Dates
  onValueChange?: (value: Dates) => void
  selection: DateSelection

  calendarIcon?: ReactNode
  prevIcon?: ReactNode
  nextIcon?: ReactNode
}
async function register() {
  await import('@southneuhof/loom-m3-core/dom/date-picker.ts')
}
export function DatePickerControl({ calendarIcon, prevIcon, nextIcon, ...props }: DatePickerControlProps) {
  const reactId = useId()
  useRipple()
  useWebParts(register)
  const {
    modelValue,
    defaultValue,
    onValueChange,
    selection,
    mode = 'inline',
    label = selection === 'date' ? 'Date' : 'Date range',
    placeholder,
    displayValue,
    minValue,
    maxValue,
    locale = 'en-US',
    disabled,
    error,
    supportingText,
    errorText,
    name,
    required,
    id = `m3-date-${reactId}`,
    confirmDocked = true,
    ...attributes
  } = props
  const range = selection !== 'date'
  const host = useRef<HTMLElement>(null)
  const initial = modelValue === undefined ? defaultValue : modelValue
  const values = Array.isArray(initial) ? initial : range ? [initial ?? '', ''] : [initial ?? '']
  useNativeValues(host, '[data-date-input]', modelValue === undefined ? undefined : values, ([start, end]) => {
    if (!start?.validity.valid || (range && (!end?.validity.valid || Boolean(start.value) !== Boolean(end.value)))) {
      return false
    }
    onValueChange?.(start.value ? (range ? [start.value, end.value] : start.value) : null)
  })
  const supporting = errorText || supportingText
  const invalid = error || Boolean(errorText)
  const popupId = `${id}-calendar`
  const supportingId = supporting ? `${id}-supporting` : undefined
  const modal = mode === 'modal' || mode === 'modal-input'
  const typed = mode === 'modal-input'
  const confirm = modal || (mode === 'docked' && confirmDocked)
  const Popup = modal ? 'dialog' : 'div'
  return (
    <loom-date-picker
      {...attributes}
      ref={host}
      data-slot="date-picker"
      data-mode={mode}
      data-selection={selection}
      data-placeholder={placeholder ?? label}
      data-display-value={displayValue}
      data-invalid={invalid ? '' : undefined}
      lang={locale}
      data-loom-date-picker-control=""
    >
      {values.map((value, index) => {
        const inputId = index ? `${id}-end` : id
        return (
          <div key={inputId} className="date-field" data-date-committed="" data-loom-date-picker-control="">
            <label htmlFor={inputId} data-slot="date-picker-label" data-loom-date-picker-control="">
              {range ? `${label} ${index ? 'end' : 'start'}` : label}
            </label>
            <input
              id={inputId}
              data-date-input=""
              type="date"
              defaultValue={value}
              name={name}
              min={minValue}
              max={maxValue}
              disabled={disabled}
              required={required}
              aria-invalid={invalid || undefined}
              aria-describedby={supportingId}
              aria-label={placeholder && !label ? placeholder : undefined}
              data-loom-date-picker-control=""
            />
          </div>
        )
      })}
      {mode !== 'inline' && (
        <button
          type="button"
          data-slot="date-picker-trigger"
          data-date-enhanced=""
          disabled={disabled}
          aria-label={`Choose ${label.toLowerCase()}`}
          aria-haspopup="dialog"
          aria-expanded="false"
          aria-controls={popupId}
          commandfor={modal ? popupId : undefined}
          command={modal ? 'show-modal' : undefined}
          popoverTarget={!modal ? popupId : undefined}
          data-loom-date-picker-control=""
        >
          {calendarIcon ?? (
            <>
              <CalendarIcon data-loom-date-picker-control="" />
            </>
          )}
          <span data-slot="date-picker-value" data-loom-date-picker-control="">
            {displayValue ?? (initial ? values.join(' – ') : (placeholder ?? label))}
          </span>
        </button>
      )}
      <Popup
        id={popupId}
        data-date-enhanced=""
        data-date-popup=""
        data-slot={mode === 'inline' ? undefined : 'date-picker-surface'}
        data-mode={mode}
        popover={mode === 'docked' ? 'auto' : undefined}
        role={mode === 'docked' ? 'dialog' : undefined}
        aria-label={mode === 'inline' ? undefined : label}
        data-loom-date-picker-control=""
      >
        {typed ? (
          <div className="date-field" data-loom-date-picker-control="">
            {values.map((value, index) => (
              <label key={index} data-loom-date-picker-control="">
                {range ? `${label} ${index ? 'end' : 'start'}` : label}
                <input
                  data-date-draft=""
                  type="date"
                  defaultValue={value}
                  min={minValue}
                  max={maxValue}
                  disabled={disabled}
                  required
                  form=""
                  data-loom-date-picker-control=""
                />
              </label>
            ))}
          </div>
        ) : (
          <DatePickerCalendar
            modelValue={initial ?? undefined}
            min={minValue}
            max={maxValue}
            locale={locale}
            disabled={disabled}
            range={range}
            prevIcon={prevIcon}
            nextIcon={nextIcon}
            data-loom-date-picker-control=""
          />
        )}
        {confirm && (
          <div data-slot="date-picker-actions" data-loom-date-picker-control="">
            <button type="button" data-slot="date-picker-cancel" data-loom-date-picker-control="">
              Cancel
            </button>
            <button
              type="button"
              data-slot="date-picker-confirm"
              disabled={disabled || !values[0] || (range && !values[1])}
              data-loom-date-picker-control=""
            >
              OK
            </button>
          </div>
        )}
      </Popup>
      {supporting && (
        <div id={supportingId} data-slot="date-picker-supporting" data-loom-date-picker-control="">
          {supporting}
        </div>
      )}
      {typed && (
        <div
          data-date-validation=""
          data-slot="date-picker-supporting"
          role="status"
          data-loom-date-picker-control=""
        />
      )}
    </loom-date-picker>
  )
}
