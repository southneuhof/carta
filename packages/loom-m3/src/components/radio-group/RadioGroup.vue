<script lang="ts">
import type { ClassValue } from '../../lib/cn'

export interface RadioGroupProps {
  orientation?: 'vertical' | 'horizontal'
  disabled?: boolean
  name?: string
  required?: boolean
  defaultValue?: string
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { RadioGroupRoot } from 'reka-ui'
import { cn } from '../../lib/cn'

const props = withDefaults(defineProps<RadioGroupProps>(), { orientation: 'vertical' })
const modelValue = defineModel<string | undefined>()
</script>

<template>
  <RadioGroupRoot
    v-slot="slotProps"
    :model-value="modelValue"
    :default-value="defaultValue"
    :orientation="orientation"
    :disabled="disabled"
    :name="name"
    :required="required"
    data-slot="radio-group"
    :class="cn('flex', orientation === 'vertical' ? 'flex-col gap-1' : 'flex-row flex-wrap gap-4', props.class)"
    @update:model-value="modelValue = typeof $event === 'string' ? $event : undefined"
  >
    <slot v-bind="slotProps" />
  </RadioGroupRoot>
</template>
