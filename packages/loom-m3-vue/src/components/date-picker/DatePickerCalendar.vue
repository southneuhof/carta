<script setup lang="ts">
import { getLocalTimeZone, today } from '@internationalized/date'
import type { CalendarDate } from '@internationalized/date'
import { Calendar } from '@ui-sdk/vue/calendar'
import type { CalendarValue } from '@ui-sdk/core/calendar'
import { computed, ref, watch } from 'vue'
import DatePickerGrid from './DatePickerGrid.vue'
import { readDate, weekOf, withinBounds } from './calendar'
import type { DatePickerValue, DateSelection } from './calendar'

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
  inline?: boolean
}>()
const emit = defineEmits<{
  select: [value: DatePickerValue]
  pending: [pending: boolean]
}>()

const range = computed(() => props.selection === 'range')
const start = computed(() => Array.isArray(props.modelValue) ? props.modelValue[0] : props.modelValue)
const value = computed(() => range.value
  ? (Array.isArray(props.modelValue) ? props.modelValue : null)
  : start.value ?? null)
const timeZone = getLocalTimeZone()
const month = ref(monthOf(clampDate(readDate(start.value) ?? today(timeZone))))
const visibleDay = computed(() => clampDate(readDate(`${month.value}-01`) ?? today(timeZone)))

watch(start, selected => {
  const date = readDate(selected)
  if (date) month.value = monthOf(clampDate(date))
})

function monthOf(date: CalendarDate) {
  return date.toString().slice(0, 7)
}

function clampDate(date: CalendarDate) {
  if (props.min && date.compare(props.min) < 0) return props.min
  if (props.max && date.compare(props.max) > 0) return props.max
  return date
}

function weekIsUnavailable(value: string) {
  const date = readDate(value)
  if (!date) return true
  return weekOf(date, props.locale).some(value => {
    const endpoint = readDate(value)
    return !endpoint || !withinBounds(endpoint, props.min, props.max)
  })
}

function select(value: CalendarValue) {
  if (typeof value === 'string') {
    const date = readDate(value)
    if (date) emit('select', props.selection === 'week' ? weekOf(date, props.locale) : value)
  } else if (range.value && Array.isArray(value) && value.length === 2) {
    emit('select', [value[0], value[1]])
  }
}
</script>

<template>
  <Calendar
    v-model:month="month"
    :mode="range ? 'range' : 'single'"
    :model-value="value"
    :min="min?.toString()"
    :max="max?.toString()"
    :unavailable="selection === 'week' ? weekIsUnavailable : undefined"
    :locale="locale"
    :time-zone="timeZone"
    :disabled="disabled"
    :months="multiMonth ? 3 : 1"
    :page-by="multiMonth ? 'page' : 'month'"
    :fixed-weeks="!multiMonth"
    :aria-label="label"
    role="application"
    @update:model-value="select"
    @anchor-change="emit('pending', $event !== null)"
  >
    <template #render="{ props: bindings, state }">
      <div v-bind="bindings" data-slot="date-picker-calendar" class="w-full min-w-0" :class="!inline && 'bg-transparent p-0'">
        <DatePickerGrid
          :visible-day="visibleDay"
          :min="min"
          :max="max"
          :locale="locale"
          :disabled="disabled"
          :docked="docked"
          :multi-month="multiMonth"
          :range="range"
          :preview="state.anchor !== null"
          :week="selection === 'week' && Array.isArray(modelValue) ? modelValue : undefined"
          @navigate="month = monthOf(clampDate($event))"
        >
          <template v-if="$slots['prev-icon']" #prev-icon><slot name="prev-icon" /></template>
          <template v-if="$slots['next-icon']" #next-icon><slot name="next-icon" /></template>
        </DatePickerGrid>
      </div>
    </template>
  </Calendar>
</template>
