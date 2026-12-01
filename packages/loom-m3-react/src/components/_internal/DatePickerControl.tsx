import { useEffect, useId, useMemo, useRef, useState, type FocusEvent, type KeyboardEvent } from 'react'
import {
  dateFieldValue, datePickerFieldDefaults, formatDatePickerSummary, isISODate, normalizeDatePickerValue, parseDatePickerInput,
  requiresDatePickerConfirmation, type DatePickerValue,
} from '@southneuhof/loom-m3-core/date-picker'
import type { DateSelection } from '@southneuhof/loom-m3-core'
import { resolveFieldState } from '@southneuhof/loom-m3-core/contracts'
import { edit } from '@southneuhof/loom-m3-core/icons'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { Icon } from '../../lib/CloseIcon'
import { useRipple } from '../../lib/useRipple'
import { useValue } from '../../lib/useValue'
import { Button } from '../Button'
import { Dialog } from '../Dialog'
import { DialogContent } from '../DialogContent'
import { DialogFooter } from '../DialogFooter'
import { DialogHeader } from '../DialogHeader'
import { DialogTitle } from '../DialogTitle'
import { DialogTrigger } from '../DialogTrigger'
import { IconButton } from '../IconButton'
import { Popover } from '../Popover'
import { PopoverContent } from '../PopoverContent'
import { PopoverAnchor } from '../PopoverParts'
import { PopoverTrigger } from '../PopoverTrigger'
import { TextField } from '../TextField'
import type { DatePickerProps } from '../DatePicker'
import { CalendarIcon } from './CalendarIcon'
import { DatePickerCalendar } from './DatePickerCalendar'

type Dates = DatePickerValue | null

export interface DatePickerControlProps extends Omit<DatePickerProps, 'modelValue' | 'defaultValue' | 'onValueChange'> {
  modelValue?: Dates
  defaultValue?: Dates
  onValueChange?: (value: Dates) => void
  selection: DateSelection
}

export function DatePickerControl({
  modelValue, defaultValue = null, onValueChange, selection, mode = 'inline', label, placeholder, displayValue, minValue,
  maxValue, locale = 'en-US', disabled, error, supportingText, errorText, name, required, teleport = true, confirmDocked,
  calendarIcon, prevIcon, nextIcon, id, className, style, onBlur, onInvalid, 'aria-invalid': ariaInvalid,
  'aria-describedby': describedBy, ...props
}: DatePickerControlProps) {
  const [value, setValue] = useValue(modelValue, defaultValue, onValueChange)
  const [open, setOpen] = useState(false)
  const [compact, setCompact] = useState(false)
  const [keepFieldFocus, setKeepFieldFocus] = useState(false)
  const [keyboard, setKeyboard] = useState(false)
  const [pending, setPending] = useState(false)
  const [draft, setDraft] = useState<Dates>(null)
  const [focused, setFocused] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [fieldInvalid, setFieldInvalid] = useState(false)
  const [fieldText, setFieldText] = useState('')
  const [manualStart, setManualStart] = useState('')
  const [manualEnd, setManualEnd] = useState('')
  const fieldScope = useRef<HTMLDivElement>(null)
  const popupScope = useRef<HTMLDivElement>(null)
  const supportingId = useId()
  const outsideAnchor = useMemo(() => [`[data-date-picker-anchor="${supportingId}"]`], [supportingId])
  const date = selection === 'date'
  const modal = mode === 'modal' || mode === 'modal-input'
  const needsConfirmation = requiresDatePickerConfirmation({ mode, selection, confirmDocked })
  const fullscreen = compact && mode === 'modal'
  const fieldDefaults = datePickerFieldDefaults(selection)
  const fieldLabel = label ?? fieldDefaults.label
  const hint = placeholder ?? fieldDefaults.placeholder
  const min = isISODate(minValue) ? minValue : undefined
  const max = isISODate(maxValue) ? maxValue : undefined
  const field = resolveFieldState({
    error: fieldInvalid || error, errorText, supportingText, ariaInvalid, ariaDescribedBy: describedBy, supportingId,
  })
  const constraints = { selection, locale, min, max }
  const manualValue = parseDatePickerInput(manualStart, constraints, manualEnd)
  const candidate = keyboard ? manualValue : pending || !draft ? undefined : normalizeDatePickerValue(draft, constraints)
  const committed = dateFieldValue(value)
  const display = displayValue ?? (committed || hint)
  const icon = calendarIcon ?? <CalendarIcon />
  useRipple()

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const viewport = window.matchMedia('(max-width: 599px)')
    const update = () => setCompact(viewport.matches)
    update()
    viewport.addEventListener('change', update)
    return () => viewport.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    if (focused && dirty) return
    setFieldText(committed)
    setDirty(false)
    setFieldInvalid(false)
  }, [committed])

  function syncManual(current: Dates) {
    setManualStart(Array.isArray(current) ? current[0] : current ?? '')
    setManualEnd(Array.isArray(current) ? current[1] : '')
  }

  function changeOpen(next: boolean) {
    if (next && !open) {
      setDraft(value)
      setPending(false)
      setKeyboard(mode === 'modal-input')
      syncManual(value)
    }
    if (!next) setKeepFieldFocus(false)
    setOpen(next)
  }

  function updateField(text: string) {
    setDirty(true)
    setFieldText(text)
    const parsed = parseDatePickerInput(text, constraints) ?? null
    const invalid = Boolean(text.trim() && !parsed)
    setFieldInvalid(invalid)
    onInvalid?.(invalid)
    if (invalid) return
    if (needsConfirmation) setDraft(parsed)
    if (dateFieldValue(parsed) !== committed) setValue(parsed)
  }

  function leave(event: FocusEvent<HTMLDivElement>) {
    const target = event.relatedTarget
    if (target instanceof Node && (fieldScope.current?.contains(target) || popupScope.current?.contains(target))) return
    if (open && modal && fieldScope.current?.contains(event.target)) return
    onBlur?.(event)
  }

  function resetField(next: DatePickerValue) {
    setFieldInvalid(false)
    setDirty(false)
    setFieldText(dateFieldValue(next))
    onInvalid?.(false)
  }

  function select(next: DatePickerValue) {
    if (needsConfirmation) {
      setDraft(next)
      if (modal) syncManual(next)
      return
    }
    setValue(next)
    setFocused(false)
    resetField(next)
    changeOpen(false)
  }

  function switchInput() {
    if (keyboard && manualValue) setDraft(manualValue)
    if (!keyboard) syncManual(draft)
    setPending(false)
    setKeyboard(!keyboard)
  }

  function confirm() {
    if (!candidate) return
    setValue(candidate)
    resetField(candidate)
    changeOpen(false)
  }

  const calendar = <DatePickerCalendar {...(mode === 'inline' ? props : {})} modelValue={needsConfirmation ? draft : value}
    selection={selection} min={min} max={max} locale={locale} label={fieldLabel} disabled={disabled}
    docked={mode === 'docked'} multiMonth={selection === 'range' && modal} id={mode === 'inline' ? id : undefined}
    aria-describedby={mode === 'inline' ? field.describedBy : undefined} aria-invalid={field.invalid || undefined}
    prevIcon={prevIcon} nextIcon={nextIcon} onSelect={select} onPending={setPending} />

  const actions = <>
    <Button variant="text" data-date-cancel="" onClick={() => changeOpen(false)}>Cancel</Button>
    <Button variant="text" data-date-confirm="" disabled={!candidate} onClick={confirm}>{fullscreen && !date ? 'Save' : 'OK'}</Button>
  </>

  return (
    <div ref={fieldScope} data-slot="date-picker" data-mode={mode} data-selection={selection}
      data-invalid={field.invalid || undefined} className={cn(className)} style={style} onBlur={leave}>
      {name && (Array.isArray(value) ? value : [committed]).map((dateValue, index) =>
        <input key={index} type="hidden" name={name} value={dateValue} disabled={disabled} />)}
      {mode === 'docked' ? (
        <Popover open={open} onOpenChange={changeOpen}>
          <PopoverAnchor asChild>
            <div data-date-picker-anchor={supportingId}>
              <TextField {...props} id={id} value={focused || dirty ? fieldText : displayValue ?? committed}
                aria-label={props['aria-label'] ?? (label ? undefined : fieldLabel)} label={label} placeholder={hint}
                disabled={disabled} required={required} error={field.invalid} supportingText={supportingText}
                errorText={errorText || (fieldInvalid ? (date ? 'Enter a valid date.' : 'Enter a valid date range.') : undefined)}
                aria-describedby={describedBy} autoComplete="off" onValueChange={updateField} onFocus={() => {
                  if (!dirty) setFieldText(committed)
                  setFocused(true)
                }} onBlur={() => {
                  setFocused(false)
                  if (!fieldInvalid) setDirty(false)
                }} onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
                  if (!event.altKey || event.key !== 'ArrowDown') return
                  event.preventDefault()
                  setKeepFieldFocus(false)
                  changeOpen(true)
                }} onClick={() => {
                  if (open) return
                  setKeepFieldFocus(true)
                  changeOpen(true)
                }} trailing={
                  <PopoverTrigger asChild>
                    <IconButton aria-label={fieldLabel} disabled={disabled} size="xs">{icon}</IconButton>
                  </PopoverTrigger>
                } />
            </div>
          </PopoverAnchor>
          <PopoverContent aria-label={fieldLabel} side="bottom" align="start" collisionPadding={8} teleport={teleport}
            preserveOutsideInteraction={outsideAnchor} autoFocusOnOpen={!keepFieldFocus} restoreFocusOnClose={!focused}
            data-picker="date" data-mode="docked">
            <div ref={popupScope}>
              {calendar}
              {needsConfirmation && <div data-slot="date-picker-actions">{actions}</div>}
            </div>
          </PopoverContent>
        </Popover>
      ) : modal ? (
        <Dialog open={open} onOpenChange={changeOpen}>
          <DialogTrigger {...props} id={id} disabled={disabled} aria-label={`${fieldLabel}, ${display}`}
            aria-invalid={field.invalid || undefined} aria-required={required || undefined} aria-describedby={field.describedBy}
            data-slot="date-picker-trigger" data-m3-action="date-picker-trigger">
            {label && <span data-slot="date-picker-label">{label}</span>}
            <span data-slot="date-picker-value" data-placeholder={!displayValue && !value ? '' : undefined}>{display}</span>
            {icon}
          </DialogTrigger>
          <DialogContent teleport={teleport} variant={fullscreen ? 'fullscreen' : 'basic'} showClose={fullscreen}
            data-picker="date" data-mode={mode} data-selection={selection}>
            <DialogHeader>
              <DialogTitle>{fieldLabel}</DialogTitle>
              <div data-date-header-row="">
                <p data-date-summary="">{formatDatePickerSummary(draft ?? undefined, selection, locale)}</p>
                <IconButton aria-label={keyboard ? 'Switch to calendar' : 'Switch to text input'} size="xs" onClick={switchInput}>
                  {keyboard ? <CalendarIcon /> : <Icon icon={edit} aria-hidden="true" />}
                </IconButton>
              </div>
            </DialogHeader>
            {keyboard ? (
              <div data-date-input-panel="" onKeyDown={event => {
                if (event.key !== 'Enter') return
                event.preventDefault()
                event.stopPropagation()
                confirm()
              }}>
                <TextField label={date ? 'Date' : 'Start date'} placeholder="YYYY-MM-DD" autoComplete="off"
                  value={manualStart} onValueChange={setManualStart} error={Boolean(manualStart && !isISODate(manualStart))} />
                {!date && selection !== 'week' && <TextField label="End date" placeholder="YYYY-MM-DD" autoComplete="off"
                  value={manualEnd} onValueChange={setManualEnd} error={Boolean(manualStart && manualEnd && !manualValue)}
                  errorText={manualStart && manualEnd && !manualValue ? 'Enter a valid date range.' : undefined} />}
                {date && isISODate(manualStart) && !manualValue && <p data-date-validation="" role="status">Choose a date within the allowed range.</p>}
              </div>
            ) : <div data-date-calendar-panel="">{calendar}</div>}
            <DialogFooter>{actions}</DialogFooter>
          </DialogContent>
        </Dialog>
      ) : calendar}
      {mode !== 'docked' && field.supporting && <p id={supportingId} data-slot="date-picker-supporting">{field.supporting}</p>}
    </div>
  )
}
