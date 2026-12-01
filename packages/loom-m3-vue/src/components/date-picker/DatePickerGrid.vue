<script setup lang="ts">
import {
  addMonths, addYears, datePickerKeyOffset, datePickerMonth, datePickerYear, datePickerYearChoices,
  formatDatePickerHeading, isDateInWeek, todayISODate, type DatePickerRange, type ISODate,
} from '@southneuhof/loom-m3-core/date-picker'
import {
  CalendarDay, CalendarGrid, CalendarHeading, CalendarNext, CalendarPrevious,
  CalendarWeekday, CalendarWeekdays, CalendarWeeks,
} from '@ui-sdk/vue/calendar'
import { computed, nextTick, ref } from 'vue'
import { useRipple } from '../../lib/useRipple'

const props = defineProps<{
  range: boolean
  preview: boolean
  week?: DatePickerRange
  visibleDay: ISODate
  min?: ISODate
  max?: ISODate
  locale: string
  disabled: boolean
  docked?: boolean
  multiMonth?: boolean
}>()

const emit = defineEmits<{ navigate: [date: ISODate] }>()
type DateMenu = 'year' | 'month'

const menu = ref<DateMenu>()
const options = ref<HTMLElement>()
let menuButton: HTMLButtonElement | undefined
const today = todayISODate()
const years = computed(() => datePickerYearChoices({ visible: props.visibleDay, current: today, min: props.min, max: props.max }))
const visibleYear = computed(() => datePickerYear(props.visibleDay))
const visibleMonth = computed(() => Number(props.visibleDay.slice(5, 7)))
const minYear = computed(() => props.min ? datePickerYear(props.min) : 1)
const maxYear = computed(() => props.max ? datePickerYear(props.max) : 9999)
const monthHeading = computed(() => formatDatePickerHeading(props.visibleDay, props.locale, 'month'))
const yearHeading = computed(() => formatDatePickerHeading(props.visibleDay, props.locale, 'year'))

function monthDate(month: number) {
  return addMonths(`${datePickerMonth(props.visibleDay)}-01`, month - visibleMonth.value)
}

async function toggleMenu(kind: DateMenu, event: Event) {
  menu.value = menu.value === kind ? undefined : kind
  menuButton = event.currentTarget instanceof HTMLButtonElement ? event.currentTarget : undefined
  if (menu.value) {
    await nextTick()
    options.value?.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus()
  }
}

async function choose(value: number) {
  emit('navigate', menu.value === 'year' ? addYears(props.visibleDay, value - visibleYear.value) : monthDate(value))
  menu.value = undefined
  await nextTick()
  menuButton?.focus()
}

function monthUnavailable(month: number) {
  const candidate = datePickerMonth(monthDate(month))
  return Boolean((props.min && candidate < datePickerMonth(props.min)) ||
    (props.max && candidate > datePickerMonth(props.max)))
}

function menuKeydown(event: KeyboardEvent) {
  const target = event.target
  if (!(target instanceof HTMLButtonElement)) return
  const value = Number(target.value)
  const offset = datePickerKeyOffset(event.key, 3)
  if (offset === undefined) return
  event.preventDefault()
  options.value?.querySelector<HTMLButtonElement>(`button[value="${value + offset}"]:enabled`)?.focus()
}

useRipple()
</script>

<template>
  <div data-slot="date-picker-calendar-header">
    <CalendarHeading v-if="docked" class="sr-only" />
    <button
      v-else
      type="button"
      :aria-expanded="menu === 'year'"
      :disabled="disabled"
      data-slot="date-picker-year-toggle"
      @click="toggleMenu('year', $event)"
    >
      <CalendarHeading>
        <template #render="{ props: bindings, state }">
          <span v-bind="bindings" data-slot="date-picker-heading">{{ state.label }}</span>
        </template>
      </CalendarHeading>
      <span data-date-chevron="down" aria-hidden="true" />
    </button>
    <div v-if="docked || !menu" data-slot="date-picker-calendar-controls">
      <CalendarPrevious>
        <template #render="{ props: bindings, state }">
          <button v-bind="bindings" :disabled="state.disabled" data-slot="date-picker-prev" data-m3-action="date-picker-prev">
            <slot name="prev-icon"><span data-date-chevron="previous" aria-hidden="true" /></slot>
          </button>
        </template>
      </CalendarPrevious>
      <button
        v-if="docked"
        type="button"
        :disabled="disabled"
        :aria-expanded="menu === 'month'"
        :aria-label="`Choose month, ${monthHeading}`"
        data-slot="date-picker-month-toggle"
        @click="toggleMenu('month', $event)"
      >{{ monthHeading }}<span data-date-chevron="down" aria-hidden="true" /></button>
      <CalendarNext>
        <template #render="{ props: bindings, state }">
          <button v-bind="bindings" :disabled="state.disabled" data-slot="date-picker-next" data-m3-action="date-picker-next">
            <slot name="next-icon"><span data-date-chevron="next" aria-hidden="true" /></slot>
          </button>
        </template>
      </CalendarNext>
    </div>
    <div v-if="docked" data-slot="date-picker-calendar-controls">
      <button
        type="button"
        :disabled="disabled || visibleYear <= minYear"
        aria-label="Previous year"
        data-slot="date-picker-prev" data-m3-action="date-picker-prev"
        @click="emit('navigate', addYears(visibleDay, -1))"
      ><span data-date-chevron="previous" aria-hidden="true" /></button>
      <button
        type="button"
        :disabled="disabled"
        :aria-expanded="menu === 'year'"
        :aria-label="`Choose year, ${visibleYear}`"
        data-slot="date-picker-year-toggle"
        @click="toggleMenu('year', $event)"
      >{{ yearHeading }}<span data-date-chevron="down" aria-hidden="true" /></button>
      <button
        type="button"
        :disabled="disabled || visibleYear >= maxYear"
        aria-label="Next year"
        data-slot="date-picker-next" data-m3-action="date-picker-next"
        @click="emit('navigate', addYears(visibleDay, 1))"
      ><span data-date-chevron="next" aria-hidden="true" /></button>
    </div>
  </div>
  <div
    v-if="menu"
    ref="options"
    :data-slot="menu === 'year' ? 'date-picker-years' : 'date-picker-months'"
    role="group"
    :aria-label="menu === 'year' ? 'Choose year' : 'Choose month'"
    @keydown="menuKeydown"
  >
    <button
      v-for="option in menu === 'year' ? years : 12"
      :key="option"
      :value="option"
      type="button"
      data-slot="date-picker-option"
      :disabled="menu === 'month' && monthUnavailable(option)"
      :aria-pressed="option === (menu === 'year' ? visibleYear : visibleMonth)"
      :tabindex="option === (menu === 'year' ? visibleYear : visibleMonth) ? 0 : -1"
      @click="choose(option)"
    >{{ menu === 'year' ? option.toLocaleString(locale, { useGrouping: false }) : formatDatePickerHeading(monthDate(option), locale, 'month') }}</button>
  </div>
  <div v-else data-slot="date-picker-grids" :data-multi-month="multiMonth || undefined">
    <CalendarGrid
      v-for="offset in (multiMonth ? 3 : 1)"
      :key="offset"
      :offset="offset - 1"
    >
      <template #render="{ props: gridBindings, state: month }">
        <table v-bind="gridBindings" data-slot="date-picker-grid">
          <caption v-if="multiMonth">{{ month.label }}</caption>
          <CalendarWeekdays v-slot="{ index }" data-slot="date-picker-grid-head">
            <CalendarWeekday :index="index">
              <template #render="{ props: weekdayBindings, state }">
                <th v-bind="weekdayBindings" data-slot="date-picker-weekday">{{ state.label }}</th>
              </template>
            </CalendarWeekday>
          </CalendarWeekdays>
          <CalendarWeeks v-slot="{ cell }" data-slot="date-picker-grid-body">
            <CalendarDay :value="cell.date">
              <template #render="{ props: bindings, state }">
                <td
                  data-slot="date-picker-grid-cell"
                  role="gridcell"
                  :aria-selected="state.outside ? undefined : (state.selected && !preview) || isDateInWeek(cell.date, week)"
                  :data-range-cell="range || week ? '' : undefined"
                >
                  <button
                    v-bind="bindings"
                    type="button"
                    role="button"
                    :aria-selected="undefined"
                    data-slot="date-picker-cell" data-m3-action="date-picker-cell"
                    :data-selected="state.selected && !preview ? 'true' : undefined"
                    :data-outside-view="state.outside || undefined"
                    :data-selection-start="state.rangeStart && !preview || undefined"
                    :data-selection-end="state.rangeEnd && !preview || undefined"
                    :data-highlighted="state.inRange && preview || undefined"
                    :data-highlighted-start="state.rangeStart && preview || undefined"
                    :data-highlighted-end="state.rangeEnd && preview || undefined"
                    :data-in-week="isDateInWeek(cell.date, week) || undefined"
                    :data-week-start="week?.[0] === cell.date || undefined"
                    :data-week-end="week?.[1] === cell.date || undefined"
                  >{{ state.label }}</button>
                </td>
              </template>
            </CalendarDay>
          </CalendarWeeks>
        </table>
      </template>
    </CalendarGrid>
  </div>
</template>
