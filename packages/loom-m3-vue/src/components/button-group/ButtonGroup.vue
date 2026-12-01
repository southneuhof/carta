<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'
import type { ButtonGroupContext } from './context'

export interface ButtonGroupProps extends Partial<ButtonGroupContext> {
  as?: string | Component
  asChild?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { ToggleGroup } from '@ui-sdk/vue/toggle'
import { computed, provide } from 'vue'
import Primitive from '../../lib/Primitive.vue'
import { buttonGroupContext } from './context'

const props = withDefaults(defineProps<ButtonGroupProps>(), {
  variant: 'standard',
  size: 'sm',
  type: 'single',
  orientation: 'horizontal',
  disabled: false,
})
const model = defineModel<string | string[] | undefined>()
provide(buttonGroupContext, props)

const selected = computed(() => Array.isArray(model.value) ? model.value : model.value === undefined ? [] : [model.value])
const groupAttrs = computed(() => ({
  'data-slot': 'button-group',
  'data-variant': props.variant,
  'data-size': props.size,
  'data-orientation': props.orientation,
  'data-disabled': props.disabled ? '' : undefined,
  class: cn(props.class),
}))

function updateValue(values: string[]) {
  if (props.type === 'single') {
    model.value = values[0]
    return
  }

  const previous = selected.value
  model.value = [
    ...previous.filter(value => values.includes(value)),
    ...values.filter(value => !previous.includes(value)),
  ]
}
</script>

<template>
  <Primitive v-if="type === 'none'" v-bind="{ ...groupAttrs, role: 'group' }" :as="as" :as-child="asChild">
    <slot />
  </Primitive>
  <ToggleGroup
    v-else
    :key="type"
    :value="selected"
    :multiple="type === 'multiple'"
    :orientation="orientation"
    :disabled="disabled"
    @update:value="updateValue"
  >
    <template #render="{ props: bindings }">
      <Primitive v-bind="{ ...bindings, ...groupAttrs }" :as="as" :as-child="asChild">
        <slot />
      </Primitive>
    </template>
  </ToggleGroup>
</template>
