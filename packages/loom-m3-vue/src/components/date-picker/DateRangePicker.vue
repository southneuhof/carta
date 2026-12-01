<script lang="ts">
import type { DateRangeUnit } from '@southneuhof/loom-m3-core'
import type { DatePickerOptions } from './calendar'

export interface DateRangePickerProps extends DatePickerOptions {
  unit?: DateRangeUnit
}
</script>

<script setup lang="ts">
import DatePickerControl from './DatePickerControl.vue'
import type { DatePickerRange, DatePickerValue } from './calendar'

defineOptions({ inheritAttrs: false })

const { unit, confirmDocked = undefined, ...options } = defineProps<DateRangePickerProps>()
const model = defineModel<DatePickerRange | undefined>()
const emit = defineEmits<{ blur: [event: FocusEvent]; invalid: [invalid: boolean] }>()

function update(value: DatePickerValue | undefined) {
  if (value === undefined || Array.isArray(value)) model.value = value
}
</script>

<template>
  <DatePickerControl
    v-bind="{ ...options, ...$attrs }"
    :selection="unit === 'week' ? 'week' : 'range'"
    :confirm-docked="confirmDocked"
    :model-value="model"
    @update:model-value="update"
    @blur="emit('blur', $event)"
    @invalid="emit('invalid', $event)"
  >
    <template v-if="$slots['calendar-icon']" #calendar-icon><slot name="calendar-icon" /></template>
    <template v-if="$slots['prev-icon']" #prev-icon><slot name="prev-icon" /></template>
    <template v-if="$slots['next-icon']" #next-icon><slot name="next-icon" /></template>
  </DatePickerControl>
</template>
