<script lang="ts">
import type { DatePickerOptions } from './calendar'

export type DatePickerProps = DatePickerOptions
</script>

<script setup lang="ts">
import DatePickerControl from './DatePickerControl.vue'
import type { DatePickerValue } from './calendar'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<DatePickerProps>(), { teleport: true, confirmDocked: undefined })
const model = defineModel<string | undefined>()
const emit = defineEmits<{ blur: [event: FocusEvent]; invalid: [invalid: boolean] }>()

function update(value: DatePickerValue | undefined) {
  if (!Array.isArray(value)) model.value = value
}
</script>

<template>
  <DatePickerControl
    v-bind="{ ...props, ...$attrs }"
    selection="date"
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
