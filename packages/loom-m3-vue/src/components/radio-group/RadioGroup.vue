<script lang="ts">
import type { ClassValue, Orientation } from '@southneuhof/loom-m3-core'

export interface RadioGroupProps {
  orientation?: Orientation
  disabled?: boolean
  name?: string
  required?: boolean
  defaultValue?: string
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { RadioGroup as SdkRadioGroup } from '@ui-sdk/vue/radio'
import { provide, toRef } from 'vue'
import { radioGroupContext } from './context'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<RadioGroupProps>(), { orientation: 'vertical' })
const modelValue = defineModel<string | undefined>()

defineSlots<{ default?: (props: { modelValue: string | undefined }) => unknown }>()

provide(radioGroupContext, {
  orientation: toRef(() => props.orientation),
  disabled: toRef(() => props.disabled),
})
</script>

<template>
  <SdkRadioGroup
    v-slot="{ state }"
    v-bind="$attrs"
    :model-value="modelValue"
    :default-value="defaultValue"
    :disabled="disabled"
    :name="name"
    :required="required"
    :aria-orientation="orientation"
    data-slot="radio-group"
    :data-orientation="orientation"
    :class="cn(props.class)"
    @update:model-value="modelValue = $event ?? undefined"
  >
    <slot :model-value="state.value ?? undefined" />
  </SdkRadioGroup>
</template>
