<script setup lang="ts">
import {
  availableDatePickerWeek, clampISODate, datePickerMonth, isISODate, normalizeDatePickerValue,
  todayISODate, type ISODate,
} from '@southneuhof/loom-m3-core/date-picker'
import { Calendar } from '@ui-sdk/vue/calendar'
import type { CalendarValue } from '@ui-sdk/core/calendar'
import { computed, ref, watch } from 'vue'
import DatePickerGrid from './DatePickerGrid.vue'
import type { DatePickerValue, DateSelection } from './calendar'

const props = defineProps<{
  modelValue?: DatePickerValue
  selection: DateSelection
  min?: ISODate
  max?: ISODate
  locale: string
  label: string
  disabled: boolean
  docked?: boolean
  multiMonth?: boolean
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
const today = todayISODate()
const clampDate = (date: ISODate) => clampISODate(date, props.min, props.max)
const month = ref(datePickerMonth(clampDate(isISODate(start.value) ? start.value : today)))
const visibleDay = computed(() => clampDate(`${month.value}-01`))

watch(start, selected => {
  if (isISODate(selected)) month.value = datePickerMonth(clampDate(selected))
})

function weekIsUnavailable(date: string) {
  return !availableDatePickerWeek(date, props.locale, props.min, props.max)
}

function select(value: CalendarValue) {
  const selected = normalizeDatePickerValue(value, props)
  if (selected) emit('select', selected)
}
</script>

<template>
  <Calendar
    v-model:month="month"
    :mode="range ? 'range' : 'single'"
    :model-value="value"
    :min="min"
    :max="max"
    :unavailable="selection === 'week' ? weekIsUnavailable : undefined"
    :locale="locale"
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
      <div v-bind="bindings" data-slot="date-picker-calendar">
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
          @navigate="month = datePickerMonth(clampDate($event))"
        >
          <template v-if="$slots['prev-icon']" #prev-icon><slot name="prev-icon" /></template>
          <template v-if="$slots['next-icon']" #next-icon><slot name="next-icon" /></template>
        </DatePickerGrid>
      </div>
    </template>
  </Calendar>
</template>
