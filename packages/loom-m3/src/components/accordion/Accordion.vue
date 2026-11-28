<script lang="ts">
import type { ClassValue } from '../../lib/cn'

export interface AccordionProps {
  type?: 'single' | 'multiple'
  collapsible?: boolean
  disabled?: boolean
  defaultValue?: string | string[]
  modelValue?: string | string[]
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { AccordionRoot } from 'reka-ui'
import { cn } from '../../lib/cn'

const props = withDefaults(defineProps<Omit<AccordionProps, 'modelValue'>>(), {
  type: 'single',
  collapsible: true,
  disabled: false,
})
const modelValue = defineModel<string | string[] | undefined>()
</script>

<template>
  <AccordionRoot
    v-slot="slotProps"
    v-model="modelValue"
    :type="type"
    :collapsible="collapsible"
    :disabled="disabled"
    :default-value="defaultValue"
    data-slot="accordion"
    :class="cn('flex flex-col divide-y divide-outline-variant overflow-hidden rounded-m3-md border border-outline-variant bg-surface-container-low', props.class)"
  >
    <slot v-bind="slotProps" />
  </AccordionRoot>
</template>
