import DatePickerDemo from '../demos/date-picker'
import TimePickerDemo from '../demos/time-picker'

export default function PickerSection() {
  return (
    <section id="pickers" aria-labelledby="pickers-title" className="grid gap-5 pb-12">
      <h2 id="pickers-title" className="m3-headline-large-emphasized mb-1">
        Pickers
      </h2>
      <section className="component-panel" aria-labelledby="date-pickers-title">
        <h3 id="date-pickers-title" className="m3-title-large-emphasized">
          Date pickers
        </h3>
        <DatePickerDemo group="dates" />
      </section>
      <section className="component-panel" aria-labelledby="range-pickers-title">
        <h3 id="range-pickers-title" className="m3-title-large-emphasized">
          Date range pickers
        </h3>
        <DatePickerDemo group="ranges" />
      </section>
      <section className="component-panel" aria-labelledby="time-pickers-title">
        <h3 id="time-pickers-title" className="m3-title-large-emphasized">
          Time pickers
        </h3>
        <TimePickerDemo />
      </section>
    </section>
  )
}
