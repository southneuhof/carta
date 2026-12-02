import {
  addYears, clampISODate, datePickerMonth, datePickerMonthChoice, datePickerMonthNumber, datePickerYear,
  datePickerYearChoice, datePickerYearChoices, formatDatePickerHeading, todayISODate,
} from '@southneuhof/loom-m3-core/date-picker'
import { handleDatePickerChoiceKeydown } from '@southneuhof/loom-m3-core/dom/date-picker-keyboard'
import { setAttributes, slotPart } from './dom.js'
import type { Slots } from './dom.js'
import { sdkPart } from './sdk-part.js'

const chevron = (doc: Document, direction: string) =>
  slotPart(doc, 'span', '', [], { 'aria-hidden': true, 'data-date-chevron': direction })

export function dateCalendar(doc: Document, slots: Slots, { range, multiMonth, docked }: {
  range: boolean
  multiMonth: boolean
  docked: boolean
}) {
  const calendar = doc.createElement('ui-calendar')
  setAttributes(calendar, {
    mode: range ? 'range' : 'single', months: multiMonth ? 3 : 1, 'page-by': multiMonth ? 'page' : 'month',
    'fixed-weeks': !multiMonth,
  })
  const nav = (direction: 'previous' | 'next') => {
    const name = direction === 'previous' ? 'prev' : 'next'
    return sdkPart(doc, direction === 'previous' ? 'ui-calendar-previous' : 'ui-calendar-next', undefined, [
      slotPart(doc, 'button', `date-picker-${name}`, slots.named.get(direction === 'previous' ? 'prev-icon' : 'next-icon') ?? [
        chevron(doc, direction),
      ], { type: 'button', 'data-m3-action': `date-picker-${name}` }),
    ])
  }

  const heading = sdkPart(doc, 'ui-calendar-heading', 'date-picker-heading')
  const yearLabel = docked ? doc.createTextNode('') : heading
  const toggle = (kind: 'year' | 'month', label: Node) => slotPart(doc, 'button', `date-picker-${kind}-toggle`, [
    label, chevron(doc, 'down'),
  ], { type: 'button', 'aria-expanded': false })
  const monthLabel = doc.createTextNode('')
  const monthToggle = toggle('month', monthLabel)
  const yearToggle = toggle('year', yearLabel)
  const controls = slotPart(doc, 'div', 'date-picker-calendar-controls', [
    nav('previous'), ...docked ? [monthToggle] : [], nav('next'),
  ])
  const previousYear = slotPart(doc, 'button', 'date-picker-prev', [chevron(doc, 'previous')], { type: 'button', 'aria-label': 'Previous year' })
  const nextYear = slotPart(doc, 'button', 'date-picker-next', [chevron(doc, 'next')], { type: 'button', 'aria-label': 'Next year' })
  const yearControls = slotPart(doc, 'div', 'date-picker-calendar-controls', [previousYear, yearToggle, nextYear])
  if (docked) heading.classList.add('sr-only')
  const header = slotPart(doc, 'div', 'date-picker-calendar-header', docked ? [heading, controls, yearControls] : [yearToggle, controls])
  const grids = slotPart(doc, 'div', 'date-picker-grids', Array.from({ length: multiMonth ? 3 : 1 }, (_, offset) => {
    const grid = sdkPart(doc, 'ui-calendar-grid', 'date-picker-grid')
    grid.offset = offset
    const weekdays = doc.createElement('template')
    weekdays.content.append(sdkPart(doc, 'ui-calendar-weekday', 'date-picker-weekday'))
    const days = doc.createElement('template')
    const day = slotPart(doc, 'ui-calendar-day', 'date-picker-cell', [], { 'data-m3-action': 'date-picker-cell' })
    days.content.append(day)
    grid.append(
      sdkPart(doc, 'ui-calendar-weekdays', 'date-picker-grid-head', [weekdays]),
      sdkPart(doc, 'ui-calendar-weeks', 'date-picker-grid-body', [days]),
    )
    return grid
  }), { 'data-multi-month': multiMonth ? '' : undefined })
  const options = slotPart(doc, 'div', 'date-picker-years', [], { role: 'group', hidden: '' })
  calendar.append(header, grids, options)

  let active: 'year' | 'month' | undefined
  const visible = () => `${calendar.month || datePickerMonth(todayISODate())}-01`
  const bounds = () => [calendar.min || undefined, calendar.max || undefined] as const
  const move = (date: string) => {
    calendar.month = datePickerMonth(clampISODate(date, ...bounds()))
    update()
  }
  const update = () => {
    const date = visible()
    const [min, max] = bounds()
    const locale = calendar.locale || 'en-US'
    const year = datePickerYear(date)
    const month = datePickerMonthNumber(date)
    yearToggle.disabled = monthToggle.disabled = calendar.disabled
    previousYear.disabled = calendar.disabled || Boolean(min && year <= datePickerYear(min))
    nextYear.disabled = calendar.disabled || Boolean(max && year >= datePickerYear(max))
    if (yearLabel instanceof Text) yearLabel.data = formatDatePickerHeading(date, locale, 'year')
    monthLabel.data = formatDatePickerHeading(date, locale, 'month')
    if (docked) {
      monthToggle.setAttribute('aria-label', `Choose month, ${monthLabel.data}`)
      yearToggle.setAttribute('aria-label', `Choose year, ${year}`)
    }
    yearToggle.setAttribute('aria-expanded', String(active === 'year'))
    monthToggle.setAttribute('aria-expanded', String(active === 'month'))
    controls.hidden = !docked && Boolean(active)
    grids.hidden = Boolean(active)
    options.hidden = !active
    if (!active) return
    const kind = active
    const years = kind === 'year'
    const values = years ? datePickerYearChoices({ visible: date, current: todayISODate(), min, max }) :
      Array.from({ length: 12 }, (_, index) => index + 1)
    options.dataset.slot = years ? 'date-picker-years' : 'date-picker-months'
    options.setAttribute('aria-label', years ? 'Choose year' : 'Choose month')
    options.replaceChildren(...values.map(value => {
      const choice = years ? datePickerYearChoice(date, value) : datePickerMonthChoice(date, value).date
      const selected = value === (years ? year : month)
      return slotPart(doc, 'button', 'date-picker-option', [doc.createTextNode(formatDatePickerHeading(choice, locale, kind))], {
        type: 'button', value, 'aria-pressed': selected, tabindex: selected ? 0 : -1,
        disabled: !years && datePickerMonthChoice(date, value, min, max).unavailable,
      })
    }))
  }

  const toggleOptions = (kind: NonNullable<typeof active>) => {
    active = active === kind ? undefined : kind
    update()
    if (active) options.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus()
  }
  yearToggle.addEventListener('click', () => toggleOptions('year'))
  monthToggle.addEventListener('click', () => toggleOptions('month'))
  previousYear.addEventListener('click', () => move(addYears(visible(), -1)))
  nextYear.addEventListener('click', () => move(addYears(visible(), 1)))
  options.addEventListener('keydown', event => handleDatePickerChoiceKeydown(event, options))
  options.addEventListener('click', event => {
    if (!(event.target instanceof HTMLButtonElement) || !active) return
    const value = Number(event.target.value)
    const kind = active
    active = undefined
    move(kind === 'year' ? datePickerYearChoice(visible(), value) : datePickerMonthChoice(visible(), value).date)
    const toggle = kind === 'year' ? yearToggle : monthToggle
    toggle.focus()
  })
  calendar.addEventListener('monthchange', () => queueMicrotask(update))
  return { calendar, update }
}

