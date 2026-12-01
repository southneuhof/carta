<script setup lang="ts">
import { getLocalTimeZone, today, type CalendarDate } from '@internationalized/date'
import {
  CalendarDay, CalendarGrid, CalendarHeading, CalendarNext, CalendarPrevious,
  CalendarWeekday, CalendarWeekdays, CalendarWeeks,
} from '@ui-sdk/vue/calendar'
import { computed, nextTick, ref } from 'vue'
import type { DatePickerRange } from './calendar'
import { useRipple } from '../../lib/useRipple'

const props = defineProps<{
  range: boolean
  preview: boolean
  week?: DatePickerRange
  visibleDay: CalendarDate
  min?: CalendarDate
  max?: CalendarDate
  locale: string
  disabled: boolean
  docked?: boolean
  multiMonth?: boolean
}>()

const emit = defineEmits<{ navigate: [date: CalendarDate] }>()
type DateMenu = 'year' | 'month'

const menu = ref<DateMenu>()
const options = ref<HTMLElement>()
let menuButton: HTMLButtonElement | undefined
const currentYear = today(getLocalTimeZone()).year
const years = computed(() => {
  const first = props.min?.year ?? Math.max(1, Math.min(props.visibleDay.year, props.max?.year ?? currentYear, currentYear) - 100)
  const last = props.max?.year ?? Math.min(9999, Math.max(props.visibleDay.year, props.min?.year ?? currentYear, currentYear) + 100)
  return Array.from({ length: Math.max(0, last - first + 1) }, (_, index) => first + index)
})

const monthFormat = computed(() => new Intl.DateTimeFormat(props.locale, { month: 'short' }))
const monthHeading = computed(() => monthFormat.value.format(props.visibleDay.toDate(getLocalTimeZone())))
function inWeek(day: string) {
  return props.week && day >= props.week[0] && day <= props.week[1]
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
  emit('navigate', menu.value === 'year' ? props.visibleDay.set({ year: value }) : props.visibleDay.set({ month: value, day: 1 }))
  menu.value = undefined
  await nextTick()
  menuButton?.focus()
}

function monthUnavailable(month: number) {
  return (props.min?.year === props.visibleDay.year && month < props.min.month)
    || (props.max?.year === props.visibleDay.year && month > props.max.month)
}

function menuKeydown(event: KeyboardEvent) {
  const target = event.target
  if (!(target instanceof HTMLButtonElement)) return
  const value = Number(target.value)
  const offset = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3 }[event.key]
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
        :disabled="disabled || (min && visibleDay.year <= min.year)"
        aria-label="Previous year"
        data-slot="date-picker-prev" data-m3-action="date-picker-prev"
        @click="emit('navigate', visibleDay.subtract({ years: 1 }))"
      ><span data-date-chevron="previous" aria-hidden="true" /></button>
      <button
        type="button"
        :disabled="disabled"
        :aria-expanded="menu === 'year'"
        :aria-label="`Choose year, ${visibleDay.year}`"
        data-slot="date-picker-year-toggle"
        @click="toggleMenu('year', $event)"
      >{{ visibleDay.year.toLocaleString(locale, { useGrouping: false }) }}<span data-date-chevron="down" aria-hidden="true" /></button>
      <button
        type="button"
        :disabled="disabled || (max && visibleDay.year >= max.year)"
        aria-label="Next year"
        data-slot="date-picker-next" data-m3-action="date-picker-next"
        @click="emit('navigate', visibleDay.add({ years: 1 }))"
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
      :aria-pressed="option === (menu === 'year' ? visibleDay.year : visibleDay.month)"
      :tabindex="option === (menu === 'year' ? visibleDay.year : visibleDay.month) ? 0 : -1"
      @click="choose(option)"
    >{{ menu === 'year' ? option.toLocaleString(locale, { useGrouping: false }) : monthFormat.format(visibleDay.set({ month: option }).toDate(getLocalTimeZone())) }}</button>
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
                  :aria-selected="state.outside ? undefined : (state.selected && !preview) || Boolean(inWeek(cell.date))"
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
                    :data-in-week="inWeek(cell.date) || undefined"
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
