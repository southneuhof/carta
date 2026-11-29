<script lang="ts">
import type { DatePickerOptions } from './calendar'

export interface DateRangePickerProps extends DatePickerOptions {
  unit?: 'arbitrary' | 'week'
}
</script>

<script setup lang="ts">
import DatePickerControl from './DatePickerControl.vue'
import type { DatePickerRange, DatePickerValue } from './calendar'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<DateRangePickerProps>(), { teleport: true, confirmDocked: true })
const model = defineModel<DatePickerRange | undefined>()
const emit = defineEmits<{ blur: [event: FocusEvent]; invalid: [invalid: boolean] }>()

function update(value: DatePickerValue | undefined) {
  if (value === undefined || Array.isArray(value)) model.value = value
}
</script>

<template>
  <DatePickerControl
    v-bind="{ ...props, ...$attrs }"
    :selection="unit === 'week' ? 'week' : 'range'"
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
