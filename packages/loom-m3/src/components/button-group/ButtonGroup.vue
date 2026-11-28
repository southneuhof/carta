<script lang="ts">
import type { ClassValue } from '../../lib/cn'
import type { ButtonGroupContext } from './context'

export interface ButtonGroupProps extends Partial<ButtonGroupContext> {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { ToggleGroupRoot } from 'reka-ui'
import type { AcceptableValue } from 'reka-ui'
import { computed, provide } from 'vue'
import { cn } from '../../lib/cn'
import { buttonGroupContext } from './context'

const props = withDefaults(defineProps<ButtonGroupProps>(), {
  variant: 'standard',
  size: 'sm',
  type: 'single',
  orientation: 'horizontal',
  disabled: false,
})
const modelValue = defineModel<string | string[] | undefined>({ default: undefined })
provide(buttonGroupContext, props)

const groupProps = computed(() => props.type === 'none'
  ? { role: 'group' }
  : {
      type: props.type,
      modelValue: modelValue.value,
      orientation: props.orientation,
      disabled: props.disabled,
      rovingFocus: true,
      'onUpdate:modelValue': updateValue,
    })

function updateValue(value: AcceptableValue | AcceptableValue[] | undefined) {
  if (value === undefined || typeof value === 'string' ||
    (Array.isArray(value) && value.every((item) => typeof item === 'string'))) {
    modelValue.value = value
  }
}
</script>

<template>
  <component
    :is="type === 'none' ? 'div' : ToggleGroupRoot"
    :key="type"
    v-bind="groupProps"
    data-slot="button-group"
    :data-variant="variant"
    :data-size="size"
    :data-orientation="orientation"
    :class="cn(
      'inline-flex items-center',
      orientation === 'vertical' && 'flex-col',
      variant === 'connected' ? 'gap-[2px]' : size === 'lg' || size === 'xl' ? 'gap-3' : 'gap-2',
      props.class,
    )"
  >
    <slot />
  </component>
</template>
