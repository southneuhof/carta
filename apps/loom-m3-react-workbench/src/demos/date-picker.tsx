import { DatePicker, DateRangePicker } from '@southneuhof/loom-m3-react'

const date = '2026-11-12'
const range: [string, string] = ['2026-11-12', '2026-11-18']

export default function DatePickerDemo({ group }: { group?: 'dates' | 'ranges' } = {}) {
  return (
    <>
      {group !== 'ranges' && (
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-2">
          <div className="grid grid-cols-1 min-w-0 gap-3">
            <h4 className="m3-title-medium">Inline calendar</h4>
            <div className="overflow-x-auto">
              <DatePicker defaultValue={date} label="Inline date" />
            </div>
          </div>
          <div className="grid min-w-0 gap-5">
            <DatePicker defaultValue={date} mode="docked" label="Docked date" minValue="2026-11-01" />
            <DatePicker defaultValue={date} mode="modal" label="Modal date" />
            <DatePicker defaultValue={date} mode="modal-input" label="Modal date input" />
          </div>
        </div>
      )}
      {!group && <h3 className="m3-title-large mt-6 mb-3">Date range pickers</h3>}
      {group !== 'dates' && (
        <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2">
          <DateRangePicker defaultValue={range} mode="docked" label="Docked date range" />
          <DateRangePicker defaultValue={range} mode="modal" label="Modal date range" />
          <DateRangePicker defaultValue={range} mode="modal-input" label="Modal range input" />
          <DateRangePicker
            defaultValue={['2026-11-09', '2026-11-15']}
            mode="docked"
            unit="week"
            locale="en-GB"
            label="Week"
          />
        </div>
      )}
    </>
  )
}
