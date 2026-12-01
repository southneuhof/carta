import { useId, useRef, type ReactNode } from 'react'
import { dateFieldValue, requiresDatePickerConfirmation, type DatePickerValue, type DateSelection } from '@southneuhof/loom-m3-core'
import type { DatePickerProps } from '../DatePicker'
import { DatePickerCalendar } from './DatePickerCalendar'
import { CalendarIcon } from './CalendarIcon'
import { Button } from '../Button'
import { IconButton } from '../IconButton'
import { Dialog } from '../Dialog'
import { DialogContent } from '../DialogContent'
import { DialogTitle } from '../DialogTitle'
import { Popover } from '../Popover'
import { PopoverContent } from '../PopoverContent'
import { TextField } from '../TextField'
import '@southneuhof/loom-m3-web/styles.css'
import { useRipple, useWebParts } from '../../lib/parts'
import { useNativeValues } from '../../lib/use-web-value'

type Dates = DatePickerValue | null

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
  const { defineDatePicker } = await import('@southneuhof/loom-m3-web/date-picker')
  await defineDatePicker()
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
    placeholder = selection === 'date' ? 'YYYY-MM-DD' : 'YYYY-MM-DD – YYYY-MM-DD',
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
    confirmDocked,
    'aria-describedby': describedBy,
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
  const validationId = `${id}-validation`
  const supportingId = supporting ? `${id}-supporting` : undefined
  const description = [describedBy, supportingId, validationId].filter(Boolean).join(' ')
  const modal = mode === 'modal' || mode === 'modal-input'
  const typed = mode === 'modal-input'
  const confirm = requiresDatePickerConfirmation({ mode, selection, confirmDocked })
  const docked = mode === 'docked'
  const Overlay = modal ? Dialog : docked ? Popover : 'div'
  const Surface = modal ? DialogContent : docked ? PopoverContent : 'div'
  const display = displayValue ?? dateFieldValue(initial)
  const icon = calendarIcon ?? <CalendarIcon />
  const draftValues = selection === 'week' ? values.slice(0, 1) : values
  const anchor = `m3-date-anchor-${reactId}`
  return (
    <loom-date-picker
      {...attributes}
      ref={host}
      data-slot="date-picker"
      data-mode={mode}
      data-selection={selection}
      data-placeholder={placeholder}
      data-display-value={displayValue}
      data-invalid={invalid ? '' : undefined}
      lang={locale}
    >
      {values.map((value, index) => {
        const inputId = `${id}-native-${index}`
        return (
          <div key={inputId} data-date-native="" data-date-committed="">
            <label htmlFor={inputId}>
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
              aria-describedby={description}
            />
          </div>
        )
      })}
      <Overlay data-date-enhanced="">
        {docked && (
          <div id={anchor} data-date-anchor="">
            <TextField
              id={id}
              label={label}
              placeholder={placeholder}
              defaultValue={display}
              disabled={disabled}
              aria-required={required || undefined}
              error={invalid}
              aria-describedby={description}
              autoComplete="off"
              data-date-entry=""
              trailing={
                <ui-popover-trigger disabled={disabled}>
                  <IconButton size="xs" disabled={disabled} aria-label={`Choose ${label.toLowerCase()}`} data-date-trigger="">
                    {icon}
                  </IconButton>
                </ui-popover-trigger>
              }
            />
          </div>
        )}
        {modal && (
          <ui-dialog-trigger disabled={disabled}>
            <button
              id={id}
              type="button"
              data-date-trigger=""
              data-slot="date-picker-trigger"
              data-m3-action="date-picker-trigger"
              disabled={disabled}
              aria-label={`Choose ${label.toLowerCase()}`}
              aria-invalid={invalid || undefined}
              aria-describedby={description}
            >
              {label && <span data-slot="date-picker-label">{label}</span>}
              <span data-slot="date-picker-value" data-placeholder={display ? undefined : ''}>{display || placeholder}</span>
              {icon}
            </button>
          </ui-dialog-trigger>
        )}
        <Surface
          {...(modal ? { showClose: true } : docked ? { anchor: `[id="${anchor}"]`, side: 'bottom', align: 'start', 'collision-padding': 8 } : {})}
          id={popupId}
          data-date-popup=""
          data-picker={mode === 'inline' ? undefined : 'date'}
          data-selection={selection}
          data-mode={mode}
          data-date-view={modal ? (typed ? 'input' : 'calendar') : undefined}
          aria-label={mode === 'inline' ? undefined : label}
          aria-labelledby={docked ? `${popupId}-label` : undefined}
        >
          {docked && <span id={`${popupId}-label`} hidden>{label}</span>}
          {modal && (
            <header data-slot="dialog-header">
              <DialogTitle>{label}</DialogTitle>
              <div data-date-header-row="">
                <p data-date-summary="" aria-live="polite" />
                <IconButton size="xs" aria-label={typed ? 'Switch to calendar' : 'Switch to text input'} data-date-mode-toggle="">
                  <span data-date-show-calendar=""><CalendarIcon /></span>
                  <svg data-date-show-input="" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25Zm17.71-10.04a.996.996 0 0 0 0-1.41l-2.51-2.51a.996.996 0 0 0-1.41 0L14.96 5.12l3.75 3.75 2-2.66Z" />
                  </svg>
                </IconButton>
              </div>
            </header>
          )}
          <div data-date-calendar-panel="" hidden={typed}>
            <DatePickerCalendar
              modelValue={initial ?? undefined}
              min={minValue}
              max={maxValue}
              locale={locale}
              disabled={disabled}
              range={range}
              multiMonth={modal && selection === 'range'}
              prevIcon={prevIcon}
              nextIcon={nextIcon}
            />
          </div>
          {modal && (
            <div data-date-input-panel="" hidden={!typed}>
              {draftValues.map((value, index) => (
                <TextField
                  key={index}
                  label={range ? `${label} ${index ? 'end' : 'start'}` : label}
                  defaultValue={value}
                  placeholder="YYYY-MM-DD"
                  disabled={disabled}
                  autoComplete="off"
                  form=""
                  data-date-draft=""
                />
              ))}
            </div>
          )}
          {confirm && (
            <div data-slot={modal ? 'dialog-footer' : 'date-picker-actions'}>
              <Button variant="text" data-date-cancel="">
                Cancel
              </Button>
              <Button variant="text" data-date-confirm="">
                <span data-date-regular-confirm="">OK</span>
                {range && mode === 'modal' && <span data-date-fullscreen-confirm="">Save</span>}
              </Button>
            </div>
          )}
        </Surface>
      </Overlay>
      {supporting && (
        <div id={supportingId} data-slot="date-picker-supporting">
          {supporting}
        </div>
      )}
      <div id={validationId} data-date-validation="" data-slot="date-picker-supporting" role="status" />
    </loom-date-picker>
  )
}
