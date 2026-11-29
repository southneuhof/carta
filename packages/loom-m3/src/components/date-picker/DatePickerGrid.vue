<script setup lang="ts">
import { getLocalTimeZone, today, type CalendarDate } from '@internationalized/date'
import {
  CalendarCell, CalendarCellTrigger, CalendarGrid, CalendarGridBody, CalendarGridHead,
  CalendarGridRow, CalendarHeadCell, CalendarHeader, CalendarHeading, CalendarNext, CalendarPrev,
  RangeCalendarCell, RangeCalendarCellTrigger, RangeCalendarGrid, RangeCalendarGridBody,
  RangeCalendarGridHead, RangeCalendarGridRow, RangeCalendarHeadCell, RangeCalendarHeader,
  RangeCalendarHeading, RangeCalendarNext, RangeCalendarPrev, type DateValue,
} from 'reka-ui'
import { computed, h, nextTick, ref } from 'vue'
import { cn } from '../../lib/cn'
import type { DatePickerValue } from './calendar'

const props = defineProps<{
  grid: { value: DateValue; rows: DateValue[][] }[]
  weekDays: string[]
  range: boolean
  week?: DatePickerValue
  visibleDay: DateValue
  min?: CalendarDate
  max?: CalendarDate
  locale: string
  disabled: boolean
  docked?: boolean
  multiMonth?: boolean
  fullscreen?: boolean
}>()

const emit = defineEmits<{ navigate: [date: DateValue] }>()
const monthButton = 'inline-flex size-10 shrink-0 items-center justify-center rounded-full m3-state-layer m3-focus-ring cursor-pointer disabled:cursor-default disabled:opacity-38 [&>svg]:size-6'
const parts = computed(() => props.range
  ? { cell: RangeCalendarCell, trigger: RangeCalendarCellTrigger, grid: RangeCalendarGrid, body: RangeCalendarGridBody, head: RangeCalendarGridHead, row: RangeCalendarGridRow, weekday: RangeCalendarHeadCell, header: RangeCalendarHeader, heading: RangeCalendarHeading, next: RangeCalendarNext, prev: RangeCalendarPrev }
  : { cell: CalendarCell, trigger: CalendarCellTrigger, grid: CalendarGrid, body: CalendarGridBody, head: CalendarGridHead, row: CalendarGridRow, weekday: CalendarHeadCell, header: CalendarHeader, heading: CalendarHeading, next: CalendarNext, prev: CalendarPrev })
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
const Chevron = ({ next = false }: { next?: boolean }) => h('svg', {
  viewBox: '0 0 24 24',
  'aria-hidden': true,
  class: 'fill-current rtl:rotate-180',
}, [
  h('path', { d: next ? 'm8.6 16.6 1.4 1.4 6-6-6-6-1.4 1.4 4.6 4.6z' : 'm15.4 7.4-1.4-1.4-6 6 6 6 1.4-1.4L10.8 12z' }),
])
const DropArrow = () => h('svg', { viewBox: '0 0 24 24', 'aria-hidden': true, class: 'size-4 shrink-0 fill-current' }, [
  h('path', { d: 'm7 10 5 5 5-5z' }),
])

function inWeek(day: DateValue) {
  return Array.isArray(props.week) && day.toString() >= props.week[0] && day.toString() <= props.week[1]
}

function weekEndpoint(day: DateValue, index: 0 | 1) {
  return Array.isArray(props.week) && day.toString() === props.week[index]
}

async function toggleMenu(kind: DateMenu, event: Event) {
  menu.value = menu.value === kind ? undefined : kind
  menuButton = event.currentTarget instanceof HTMLButtonElement ? event.currentTarget : undefined
  if (menu.value) {
    await nextTick()
    options.value?.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus()
  }
}

function navigate(date: DateValue) {
  if (props.min && date.compare(props.min) < 0) date = props.min
  if (props.max && date.compare(props.max) > 0) date = props.max
  emit('navigate', date)
}

async function choose(value: number) {
  navigate(menu.value === 'year' ? props.visibleDay.set({ year: value }) : props.visibleDay.set({ month: value, day: 1 }))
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
</script>

<template>
  <component :is="parts.header" data-slot="date-picker-calendar-header" class="mb-1 flex min-h-12 items-center justify-between gap-1">
    <template v-if="docked">
      <component :is="parts.heading" class="sr-only" />
      <div class="flex min-w-0 items-center">
        <component :is="parts.prev" data-slot="date-picker-prev" :class="monthButton">
          <slot name="prev-icon"><Chevron /></slot>
        </component>
        <button type="button" :disabled="disabled" :aria-expanded="menu === 'month'" :aria-label="`Choose month, ${monthHeading}`" class="flex min-h-10 items-center gap-1 rounded-full px-1 m3-label-large m3-state-layer m3-focus-ring enabled:cursor-pointer" @click="toggleMenu('month', $event)">
          {{ monthHeading }}<DropArrow />
        </button>
        <component :is="parts.next" data-slot="date-picker-next" :class="monthButton">
          <slot name="next-icon"><Chevron :next="true" /></slot>
        </component>
      </div>
      <div class="flex min-w-0 items-center">
        <button type="button" :disabled="disabled || (min && visibleDay.year <= min.year)" aria-label="Previous year" :class="monthButton" @click="navigate(visibleDay.subtract({ years: 1 }))"><Chevron /></button>
        <button type="button" :disabled="disabled" :aria-expanded="menu === 'year'" :aria-label="`Choose year, ${visibleDay.year}`" class="flex min-h-10 items-center gap-1 rounded-full px-1 m3-label-large m3-state-layer m3-focus-ring enabled:cursor-pointer" @click="toggleMenu('year', $event)">
          {{ visibleDay.year.toLocaleString(locale, { useGrouping: false }) }}<DropArrow />
        </button>
        <button type="button" :disabled="disabled || (max && visibleDay.year >= max.year)" aria-label="Next year" :class="monthButton" @click="navigate(visibleDay.add({ years: 1 }))"><Chevron :next="true" /></button>
      </div>
    </template>
    <template v-else>
      <button
        type="button"
        :aria-expanded="menu === 'year'"
        :disabled="disabled"
        data-slot="date-picker-year-toggle"
        class="inline-flex min-h-10 min-w-0 items-center gap-1 rounded-full px-2 m3-label-large m3-state-layer m3-focus-ring enabled:cursor-pointer disabled:opacity-38"
        @click="toggleMenu('year', $event)"
      >
        <component :is="parts.heading" data-slot="date-picker-heading" />
        <DropArrow :class="menu === 'year' && 'rotate-180'" />
      </button>
      <div v-if="!menu" class="flex shrink-0">
        <component :is="parts.prev" data-slot="date-picker-prev" :class="monthButton">
          <slot name="prev-icon"><Chevron /></slot>
        </component>
        <component :is="parts.next" data-slot="date-picker-next" :class="monthButton">
          <slot name="next-icon"><Chevron :next="true" /></slot>
        </component>
      </div>
    </template>
  </component>
  <div
    v-if="menu"
    ref="options"
    :data-slot="menu === 'year' ? 'date-picker-years' : 'date-picker-months'"
    role="group"
    :aria-label="menu === 'year' ? 'Choose year' : 'Choose month'"
    class="grid h-70 grid-cols-3 content-start gap-1 overflow-auto p-1"
    @keydown="menuKeydown"
  >
    <button
      v-for="option in menu === 'year' ? years : 12"
      :key="option"
      :value="option"
      type="button"
      :disabled="menu === 'month' && monthUnavailable(option)"
      :aria-pressed="option === (menu === 'year' ? visibleDay.year : visibleDay.month)"
      :tabindex="option === (menu === 'year' ? visibleDay.year : visibleDay.month) ? 0 : -1"
      class="h-10 rounded-full m3-body-medium m3-state-layer m3-focus-ring enabled:cursor-pointer disabled:opacity-38 aria-pressed:bg-primary aria-pressed:text-on-primary"
      @click="choose(option)"
    >{{ menu === 'year' ? option.toLocaleString(locale, { useGrouping: false }) : monthFormat.format(visibleDay.set({ month: option }).toDate(getLocalTimeZone())) }}</button>
  </div>
  <div
    v-else
    :class="multiMonth && cn('space-y-3 overflow-y-auto overscroll-contain', fullscreen ? 'max-h-[calc(100dvh-12rem)]' : 'max-h-[min(44dvh,24rem)]')"
  >
    <component :is="parts.grid" v-for="month in grid" :key="month.value.toString()" data-slot="date-picker-grid" class="w-full table-fixed border-collapse">
      <caption v-if="multiMonth" class="pt-2 text-start m3-title-small">
        {{ new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(month.value.toDate(getLocalTimeZone())) }}
      </caption>
      <component :is="parts.head" data-slot="date-picker-grid-head">
        <component :is="parts.row" data-slot="date-picker-weekdays">
          <component
            :is="parts.weekday"
            v-for="(day, index) in weekDays"
            :key="index"
            v-bind="{ scope: 'col' }"
            data-slot="date-picker-weekday"
            class="h-10 text-on-surface-variant m3-label-medium"
          >{{ day }}</component>
        </component>
      </component>
      <component :is="parts.body" data-slot="date-picker-grid-body">
        <component :is="parts.row" v-for="weekRow in month.rows" :key="weekRow[0]?.toString()" data-slot="date-picker-week">
          <component
            :is="parts.cell"
            v-for="day in weekRow"
            :key="day.toString()"
            :date="day"
            data-slot="date-picker-grid-cell"
            :data-range-cell="range || Array.isArray(week) ? '' : undefined"
            class="relative h-10 p-0 text-center"
          >
            <component
              :is="parts.trigger"
              as="button"
              v-bind="{ type: 'button' }"
              :day="day"
              :month="month.value"
              data-slot="date-picker-cell"
              :data-in-week="inWeek(day) ? '' : undefined"
              :data-week-start="weekEndpoint(day, 0) ? '' : undefined"
              :data-week-end="weekEndpoint(day, 1) ? '' : undefined"
              :class="cn(
                'relative inline-grid h-10 w-full max-w-10 place-items-center rounded-full m3-body-medium m3-state-layer m3-focus-ring cursor-pointer data-[today]:ring-1 data-[today]:ring-inset data-[today]:ring-primary data-[today]:text-primary data-[disabled]:cursor-default data-[disabled]:opacity-38 data-[unavailable]:cursor-default data-[unavailable]:opacity-38',
                multiMonth ? 'data-[outside-view]:invisible' : 'data-[outside-view]:opacity-38',
                range
                  ? 'data-[selected]:text-on-secondary-container data-[selection-start]:bg-primary data-[selection-end]:bg-primary data-[selection-start]:text-on-primary data-[selection-end]:text-on-primary'
                  : 'data-[in-week]:text-on-secondary-container data-[week-start]:bg-primary data-[week-end]:bg-primary data-[week-start]:text-on-primary data-[week-end]:text-on-primary data-[selected]:bg-primary data-[selected]:text-on-primary',
              )"
            />
          </component>
        </component>
      </component>
    </component>
  </div>
</template>

<style scoped>
[data-range-cell]:has(> :is([data-selected], [data-highlighted], [data-in-week]):not([data-outside-view]))::before {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: var(--md-sys-color-secondary-container);
  content: '';
}

[data-range-cell]:has(> :is([data-selection-start], [data-highlighted-start], [data-week-start]))::before {
  inset-inline-start: 50%;
}

[data-range-cell]:has(> :is([data-selection-end], [data-highlighted-end], [data-week-end]))::before {
  inset-inline-end: 50%;
}
</style>
