import { useEffect, useState, type ReactNode } from 'react'
import {
  availableDatePickerWeek, clampISODate, datePickerMonth, isISODate, normalizeDatePickerValue,
  todayISODate, type DatePickerValue, type ISODate,
} from '@southneuhof/loom-m3-core/date-picker'
import type { DateSelection } from '@southneuhof/loom-m3-core'
import { Calendar } from '@ui-sdk/react/calendar'
import type { HTMLAttributes } from '../../lib/attributes'
import { DatePickerGrid } from './DatePickerGrid'

export interface DatePickerCalendarProps extends HTMLAttributes<'div', 'onSelect' | 'defaultValue'> {
  modelValue: DatePickerValue | null
  selection: DateSelection
  min?: ISODate
  max?: ISODate
  locale: string
  label: string
  disabled?: boolean
  docked?: boolean
  multiMonth?: boolean
  prevIcon?: ReactNode
  nextIcon?: ReactNode
  onSelect: (value: DatePickerValue) => void
  onPending: (pending: boolean) => void
}

export function DatePickerCalendar({
  modelValue, selection, min, max, locale, label, disabled, docked, multiMonth, prevIcon, nextIcon, onSelect, onPending, ...props
}: DatePickerCalendarProps) {
  const range = selection === 'range'
  const start = Array.isArray(modelValue) ? modelValue[0] : modelValue
  const value = range ? Array.isArray(modelValue) ? modelValue : null : start
  const [month, setMonth] = useState(() => datePickerMonth(clampISODate(isISODate(start) ? start : todayISODate(), min, max)))
  useEffect(() => {
    if (isISODate(start)) setMonth(datePickerMonth(clampISODate(start, min, max)))
  }, [start, min, max])

  return (
    <Calendar {...props} month={month} onMonthChange={setMonth} mode={range ? 'range' : 'single'} value={value}
      min={min} max={max} unavailable={selection === 'week' ? date => !availableDatePickerWeek(date, locale, min, max) : undefined}
      locale={locale} disabled={disabled} months={multiMonth ? 3 : 1} pageBy={multiMonth ? 'page' : 'month'} fixedWeeks={!multiMonth}
      aria-label={label} role="application" render={bindings => <div {...bindings} data-slot="date-picker-calendar" />} onValueChange={next => {
        const selected = normalizeDatePickerValue(next, { selection, locale, min, max })
        if (selected) onSelect(selected)
      }} onAnchorChange={anchor => onPending(anchor !== null)}>
      {state => <DatePickerGrid visibleDay={clampISODate(`${month}-01`, min, max)} min={min} max={max} locale={locale}
        disabled={disabled} docked={docked} multiMonth={multiMonth} range={range} preview={state.anchor !== null}
        week={selection === 'week' && Array.isArray(modelValue) ? modelValue : undefined}
        prevIcon={prevIcon} nextIcon={nextIcon} onNavigate={date => setMonth(datePickerMonth(clampISODate(date, min, max)))} />}
    </Calendar>
  )
}
