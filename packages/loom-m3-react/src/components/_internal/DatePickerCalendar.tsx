import { type ReactNode } from 'react'
import '@southneuhof/loom-m3-web/styles.css'
import { useRipple, useWebParts } from '../../lib/parts'
export interface DatePickerCalendarProps {
  modelValue?: string | [string, string]
  min?: string
  max?: string
  locale: string
  disabled?: boolean
  range?: boolean
  multiMonth?: boolean

  prevIcon?: ReactNode
  nextIcon?: ReactNode
}
async function register() {
  const { defineSdkSlots } = await import('@southneuhof/loom-m3-web/sdk-slots')
  defineSdkSlots()
  await import('@ui-sdk/web/calendar')
}
export function DatePickerCalendar({ prevIcon, nextIcon, ...props }: DatePickerCalendarProps) {
  useRipple()
  useWebParts(register)
  const { modelValue, min, max, locale, disabled, range, multiMonth } = props
  const months = multiMonth ? [0, 1, 2] : [0]
  return (
    <loom-sdk-slots>
      <div data-slot="date-picker-calendar">
        <ui-calendar
          min={min}
          max={max}
          locale={locale}
          disabled={disabled}
          mode={range ? 'range' : 'single'}
          months={months.length}
          page-by={multiMonth ? 'page' : 'month'}
          fixed-weeks={!multiMonth}
          default-value={Array.isArray(modelValue) ? modelValue.join(',') : modelValue}
        >
          <div data-slot="date-picker-calendar-header">
            <ui-calendar-previous>
              <button
                type="button"
                data-slot="date-picker-prev"
                data-m3-action="date-picker-prev"
              >
                {prevIcon ?? <span data-date-chevron="previous" aria-hidden="true" />}
              </button>
            </ui-calendar-previous>
            <ui-calendar-heading
              data-slot="date-picker-heading"
              data-loom-slot="date-picker-heading"
            />
            <ui-calendar-next>
              <button
                type="button"
                data-slot="date-picker-next"
                data-m3-action="date-picker-next"
              >
                {nextIcon ?? <span data-date-chevron="next" aria-hidden="true" />}
              </button>
            </ui-calendar-next>
          </div>
          <div data-slot="date-picker-grids" data-multi-month={multiMonth ? '' : undefined}>
            {months.map(offset => (
              <ui-calendar-grid key={offset} offset={offset} data-slot="date-picker-grid" data-loom-slot="date-picker-grid">
                <ui-calendar-weekdays data-slot="date-picker-grid-head" data-loom-slot="date-picker-grid-head">
                  <template dangerouslySetInnerHTML={{ __html: '<ui-calendar-weekday data-slot="date-picker-weekday" data-loom-slot="date-picker-weekday"></ui-calendar-weekday>' }} />
                </ui-calendar-weekdays>
                <ui-calendar-weeks data-slot="date-picker-grid-body" data-loom-slot="date-picker-grid-body">
                  <template dangerouslySetInnerHTML={{ __html: '<ui-calendar-day data-slot="date-picker-cell" data-m3-action="date-picker-cell"></ui-calendar-day>' }} />
                </ui-calendar-weeks>
              </ui-calendar-grid>
            ))}
          </div>
        </ui-calendar>
      </div>
    </loom-sdk-slots>
  )
}
