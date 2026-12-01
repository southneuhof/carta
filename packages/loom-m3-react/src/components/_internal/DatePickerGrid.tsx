import { useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { handleDatePickerChoiceKeydown } from '@southneuhof/loom-m3-core'
import {
  addYears, datePickerMonthChoice, datePickerMonthNumber, datePickerYear, datePickerYearChoice, datePickerYearChoices,
  formatDatePickerHeading, isDateInWeek, todayISODate, type DatePickerRange, type ISODate,
} from '@southneuhof/loom-m3-core/date-picker'
import {
  CalendarDay, CalendarGrid, CalendarHeading, CalendarNext, CalendarPrevious,
  CalendarWeekday, CalendarWeekdays, CalendarWeeks,
} from '@ui-sdk/react/calendar'
import { useRipple } from '../../lib/useRipple'

interface DatePickerGridProps {
  range: boolean
  preview: boolean
  week?: DatePickerRange
  visibleDay: ISODate
  min?: ISODate
  max?: ISODate
  locale: string
  disabled?: boolean
  docked?: boolean
  multiMonth?: boolean
  prevIcon?: ReactNode
  nextIcon?: ReactNode
  onNavigate: (date: ISODate) => void
}

type DateMenu = 'year' | 'month'

export function DatePickerGrid({
  range, preview, week, visibleDay, min, max, locale, disabled, docked, multiMonth, prevIcon, nextIcon, onNavigate,
}: DatePickerGridProps) {
  const [menu, setMenu] = useState<DateMenu>()
  const options = useRef<HTMLDivElement>(null)
  const menuButton = useRef<HTMLButtonElement>(null)
  const visibleYear = datePickerYear(visibleDay)
  const visibleMonth = datePickerMonthNumber(visibleDay)
  const monthHeading = formatDatePickerHeading(visibleDay, locale, 'month')
  const yearHeading = formatDatePickerHeading(visibleDay, locale, 'year')
  useRipple()

  useLayoutEffect(() => {
    if (menu) options.current?.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus()
    else menuButton.current?.focus()
  }, [menu])

  function toggleMenu(kind: DateMenu, event: MouseEvent<HTMLButtonElement>) {
    menuButton.current = event.currentTarget
    setMenu(menu === kind ? undefined : kind)
  }

  function choose(value: number) {
    onNavigate(menu === 'year' ? datePickerYearChoice(visibleDay, value) : datePickerMonthChoice(visibleDay, value).date)
    setMenu(undefined)
  }

  return (
    <>
      <div data-slot="date-picker-calendar-header">
        {docked ? <CalendarHeading className="sr-only" /> : (
          <button type="button" aria-expanded={menu === 'year'} disabled={disabled} data-slot="date-picker-year-toggle"
            onClick={event => toggleMenu('year', event)}>
            <CalendarHeading render={bindings => <span {...bindings} data-slot="date-picker-heading" />} />
            <span data-date-chevron="down" aria-hidden="true" />
          </button>
        )}
        {(docked || !menu) && <div data-slot="date-picker-calendar-controls">
          <CalendarPrevious render={(bindings, state) => <button {...bindings} disabled={state.disabled}
            data-slot="date-picker-prev" data-m3-action="date-picker-prev">{prevIcon ?? <span data-date-chevron="previous" aria-hidden="true" />}</button>} />
          {docked && <button type="button" disabled={disabled} aria-expanded={menu === 'month'} aria-label={`Choose month, ${monthHeading}`}
            data-slot="date-picker-month-toggle" onClick={event => toggleMenu('month', event)}>
            {monthHeading}<span data-date-chevron="down" aria-hidden="true" />
          </button>}
          <CalendarNext render={(bindings, state) => <button {...bindings} disabled={state.disabled}
            data-slot="date-picker-next" data-m3-action="date-picker-next">{nextIcon ?? <span data-date-chevron="next" aria-hidden="true" />}</button>} />
        </div>}
        {docked && <div data-slot="date-picker-calendar-controls">
          <button type="button" disabled={disabled || visibleYear <= (min ? datePickerYear(min) : 1)} aria-label="Previous year"
            data-slot="date-picker-prev" data-m3-action="date-picker-prev" onClick={() => onNavigate(addYears(visibleDay, -1))}>
            <span data-date-chevron="previous" aria-hidden="true" />
          </button>
          <button type="button" disabled={disabled} aria-expanded={menu === 'year'} aria-label={`Choose year, ${visibleYear}`}
            data-slot="date-picker-year-toggle" onClick={event => toggleMenu('year', event)}>
            {yearHeading}<span data-date-chevron="down" aria-hidden="true" />
          </button>
          <button type="button" disabled={disabled || visibleYear >= (max ? datePickerYear(max) : 9999)} aria-label="Next year"
            data-slot="date-picker-next" data-m3-action="date-picker-next" onClick={() => onNavigate(addYears(visibleDay, 1))}>
            <span data-date-chevron="next" aria-hidden="true" />
          </button>
        </div>}
      </div>
      {menu ? (
        <div ref={options} data-slot={menu === 'year' ? 'date-picker-years' : 'date-picker-months'} role="group"
          aria-label={menu === 'year' ? 'Choose year' : 'Choose month'} onKeyDown={event => handleDatePickerChoiceKeydown(event.nativeEvent, event.currentTarget)}>
          {(menu === 'year' ? datePickerYearChoices({ visible: visibleDay, current: todayISODate(), min, max })
            : Array.from({ length: 12 }, (_, index) => index + 1)).map(option => {
            const selected = option === (menu === 'year' ? visibleYear : visibleMonth)
            return <button key={option} value={option} type="button" data-slot="date-picker-option"
              disabled={menu === 'month' && datePickerMonthChoice(visibleDay, option, min, max).unavailable} aria-pressed={selected} tabIndex={selected ? 0 : -1}
              onClick={() => choose(option)}>
              {menu === 'year' ? option.toLocaleString(locale, { useGrouping: false }) : formatDatePickerHeading(datePickerMonthChoice(visibleDay, option).date, locale, 'month')}
            </button>
          })}
        </div>
      ) : (
        <div data-slot="date-picker-grids" data-multi-month={multiMonth || undefined}>
          {(multiMonth ? [0, 1, 2] : [0]).map(offset => (
            <CalendarGrid key={offset} offset={offset} render={bindings => <table {...bindings} data-slot="date-picker-grid" />}>
              {month => <>
                {multiMonth && <caption>{month.label}</caption>}
                <CalendarWeekdays data-slot="date-picker-grid-head">
                  {index => <CalendarWeekday index={index} render={bindings => <th {...bindings} data-slot="date-picker-weekday" />} />}
                </CalendarWeekdays>
                <CalendarWeeks data-slot="date-picker-grid-body">
                  {cell => <CalendarDay value={cell.date} render={(bindings, state) => {
                    const inWeek = isDateInWeek(cell.date, week)
                    return <td data-slot="date-picker-grid-cell" role="gridcell"
                      aria-selected={state.outside ? undefined : (state.selected && !preview) || inWeek} data-range-cell={range || week ? '' : undefined}>
                      <button {...bindings} type="button" role="button" aria-selected={undefined} data-slot="date-picker-cell"
                        data-m3-action="date-picker-cell" data-selected={state.selected && !preview ? 'true' : undefined}
                        data-outside-view={state.outside || undefined} data-selection-start={state.rangeStart && !preview || undefined}
                        data-selection-end={state.rangeEnd && !preview || undefined} data-highlighted={state.inRange && preview || undefined}
                        data-highlighted-start={state.rangeStart && preview || undefined} data-highlighted-end={state.rangeEnd && preview || undefined}
                        data-in-week={inWeek || undefined} data-week-start={week?.[0] === cell.date || undefined}
                        data-week-end={week?.[1] === cell.date || undefined}>{state.label}</button>
                    </td>
                  }} />}
                </CalendarWeeks>
              </>}
            </CalendarGrid>
          ))}
        </div>
      )}
    </>
  )
}
