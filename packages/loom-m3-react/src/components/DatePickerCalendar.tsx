import { type ReactNode } from 'react'
import '@southneuhof/loom-m3-core/styles/sdk-slots.css'
import './DatePickerCalendar.css'
import { useRipple, useWebParts } from '../lib/parts'
export interface DatePickerCalendarProps {
  modelValue?: string | [string, string]
  min?: string
  max?: string
  locale: string
  disabled?: boolean
  range?: boolean

  prevIcon?: ReactNode
  nextIcon?: ReactNode
}
async function register() {
  await import('@southneuhof/loom-m3-core/dom/sdk-slots.ts')
  await import('@ui-sdk/web/calendar')
}
export function DatePickerCalendar({ prevIcon, nextIcon, ...props }: DatePickerCalendarProps) {
  useRipple()
  useWebParts(register)
  const { modelValue, min, max, locale, disabled, range } = props
  return (
    <loom-sdk-slots data-loom-date-picker-calendar="">
      <div data-slot="date-picker-calendar" data-loom-date-picker-calendar="">
        <ui-calendar
          min={min}
          max={max}
          locale={locale}
          disabled={disabled}
          mode={range ? 'range' : 'single'}
          default-value={Array.isArray(modelValue) ? modelValue.join(',') : modelValue}
          data-loom-date-picker-calendar=""
        >
          <div data-slot="date-picker-calendar-header" data-loom-date-picker-calendar="">
            <ui-calendar-previous data-loom-date-picker-calendar="">
              <button
                type="button"
                data-slot="date-picker-prev"
                data-loom-slot="date-picker-prev"
                data-loom-date-picker-calendar=""
              >
                {prevIcon ?? <>‹</>}
              </button>
            </ui-calendar-previous>
            <ui-calendar-heading
              data-slot="date-picker-heading"
              data-loom-slot="date-picker-heading"
              data-loom-date-picker-calendar=""
            />
            <ui-calendar-next data-loom-date-picker-calendar="">
              <button
                type="button"
                data-slot="date-picker-next"
                data-loom-slot="date-picker-next"
                data-loom-date-picker-calendar=""
              >
                {nextIcon ?? <>›</>}
              </button>
            </ui-calendar-next>
          </div>
          <ui-calendar-grid
            className="date-grid"
            data-slot="date-picker-grid"
            data-loom-slot="date-picker-grid"
            data-loom-date-picker-calendar=""
          >
            <ui-calendar-weekdays
              data-slot="date-picker-grid-head"
              data-loom-slot="date-picker-grid-head"
              data-loom-date-picker-calendar=""
            >
              <template data-loom-date-picker-calendar="" dangerouslySetInnerHTML={{ __html: '<ui-calendar-weekday data-slot="date-picker-weekday" data-loom-slot="date-picker-weekday" data-loom-date-picker-calendar></ui-calendar-weekday>' }} />
            </ui-calendar-weekdays>
            <ui-calendar-weeks
              data-slot="date-picker-grid-body"
              data-loom-slot="date-picker-grid-body"
              data-loom-date-picker-calendar=""
            >
              <template data-loom-date-picker-calendar="" dangerouslySetInnerHTML={{ __html: '<ui-calendar-day data-slot="date-picker-cell" data-loom-slot="date-picker-cell" data-loom-date-picker-calendar></ui-calendar-day>' }} />
            </ui-calendar-weeks>
          </ui-calendar-grid>
        </ui-calendar>
      </div>
    </loom-sdk-slots>
  )
}
