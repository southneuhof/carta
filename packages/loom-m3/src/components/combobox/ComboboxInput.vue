<script lang="ts">
import type { ComboboxInputProps as RootProps } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface ComboboxInputProps extends RootProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { ComboboxInput, useForwardPropsEmits } from 'reka-ui'
import type { ComboboxInputEmits } from 'reka-ui'
import { inject } from 'vue'
import { cn } from '../../lib/cn'
import { fieldControl } from '../../lib/field-classes'
import { comboboxFieldContext } from './ComboboxAnchor.vue'

defineOptions({ inheritAttrs: false })

const { class: className, ...props } = defineProps<ComboboxInputProps>()
const emit = defineEmits<ComboboxInputEmits>()
const forwarded = useForwardPropsEmits(props, emit)
const field = inject(comboboxFieldContext, undefined)
</script>

<template>
  <ComboboxInput
    v-bind="{ ...forwarded, ...$attrs, ...(field?.invalid ? { 'aria-invalid': true } : {}) }"
    :disabled="props.disabled || field?.disabled"
    data-slot="combobox-input"
    :class="cn(fieldControl, 'w-full', className)"
  />
</template>
