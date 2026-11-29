<script setup lang="ts">
import { endOfWeek, getDayOfWeek, getLocalTimeZone, startOfWeek, today, type CalendarDate } from '@internationalized/date'
import { CalendarRoot, RangeCalendarRoot, type DateRange, type DateValue } from 'reka-ui'
import { computed, shallowRef, watch } from 'vue'
import DatePickerGrid from './DatePickerGrid.vue'
import { type DatePickerValue, type DateSelection, readDate, weekOf, withinBounds } from './calendar'

const props = defineProps<{
  modelValue?: DatePickerValue
  selection: DateSelection
  min?: CalendarDate
  max?: CalendarDate
  locale: string
  label: string
  disabled: boolean
  docked?: boolean
  multiMonth?: boolean
  fullscreen?: boolean
}>()

const emit = defineEmits<{
  select: [value: DatePickerValue]
  pending: [pending: boolean]
}>()

const initial = today(getLocalTimeZone())
const startDay = computed(() => readDate(Array.isArray(props.modelValue) ? props.modelValue[0] : props.modelValue))
const endDay = computed(() => readDate(Array.isArray(props.modelValue) ? props.modelValue[1] : undefined))
const rangeValue = shallowRef<DateRange>({ start: startDay.value, end: endDay.value })
const visibleDay = shallowRef<DateValue>(clampDate(startDay.value ?? initial))
const isRange = computed(() => props.selection === 'range')
const weekDays = [0, 1, 2, 3, 4, 5, 6] as const
const weekStartsOn = computed(() => weekDays[getDayOfWeek(startOfWeek(initial, props.locale), 'en-US')] ?? 0)

watch([startDay, endDay], ([start, end]) => {
  rangeValue.value = { start, end }
  if (start) visibleDay.value = clampDate(start)
})

const common = computed(() => ({
  minValue: props.min,
  maxValue: props.max,
  locale: props.locale,
  weekStartsOn: weekStartsOn.value,
  calendarLabel: props.label,
  disabled: props.disabled,
  'data-slot': 'date-picker-calendar',
  class: 'w-full min-w-0 text-on-surface',
  fixedWeeks: !props.multiMonth,
  preventDeselect: true,
}))

const gridProps = computed(() => ({
  visibleDay: visibleDay.value,
  min: props.min,
  max: props.max,
  locale: props.locale,
  disabled: props.disabled,
  docked: props.docked,
  multiMonth: props.multiMonth,
  fullscreen: props.fullscreen,
}))

function clampDate(day: CalendarDate) {
  if (props.min && day.compare(props.min) < 0) return props.min
  if (props.max && day.compare(props.max) > 0) return props.max
  return day
}

function weekIsUnavailable(day: DateValue) {
  if (props.selection !== 'week') return false
  return [startOfWeek(day, props.locale), endOfWeek(day, props.locale)].some(date => {
    return (props.min && date.compare(props.min) < 0) || (props.max && date.compare(props.max) > 0)
  })
}

function select(value?: DateRange | DateValue | DateValue[]) {
  if (!value || Array.isArray(value)) return
  if ('start' in value) {
    rangeValue.value = value
    emit('pending', Boolean(value.start && !value.end))
    if (value.start && value.end) emit('select', [value.start.toString(), value.end.toString()])
    return
  }
  const date = readDate(value.toString())
  if (!date || !withinBounds(date, props.min, props.max)) return
  emit('select', props.selection === 'week' ? weekOf(date, props.locale) : date.toString())
}
</script>

<template>
  <RangeCalendarRoot
    v-if="isRange"
    v-slot="{ grid, weekDays: labels }"
    v-model:placeholder="visibleDay"
    v-bind="common"
    :model-value="rangeValue"
    :number-of-months="multiMonth ? 3 : 1"
    :paged-navigation="multiMonth"
    @update:model-value="select"
  >
    <DatePickerGrid
      v-bind="gridProps"
      :grid="grid"
      :week-days="labels"
      range
      @navigate="visibleDay = $event"
    >
      <template v-if="$slots['prev-icon']" #prev-icon><slot name="prev-icon" /></template>
      <template v-if="$slots['next-icon']" #next-icon><slot name="next-icon" /></template>
    </DatePickerGrid>
  </RangeCalendarRoot>
  <CalendarRoot
    v-else
    v-slot="{ grid, weekDays: labels }"
    v-model:placeholder="visibleDay"
    v-bind="common"
    :model-value="startDay"
    :is-date-unavailable="weekIsUnavailable"
    @update:model-value="select"
  >
    <DatePickerGrid
      v-bind="gridProps"
      :grid="grid"
      :week-days="labels"
      :range="false"
      :week="selection === 'week' ? modelValue : undefined"
      @navigate="visibleDay = $event"
    >
      <template v-if="$slots['prev-icon']" #prev-icon><slot name="prev-icon" /></template>
      <template v-if="$slots['next-icon']" #next-icon><slot name="next-icon" /></template>
    </DatePickerGrid>
  </CalendarRoot>
</template>
