<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'

export interface ButtonGroupItemProps {
  value?: string
  disabled?: boolean
  as?: string | Component
  asChild?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { Toggle } from '@ui-sdk/vue/toggle'
import { computed, h, inject, useId, useSlots } from 'vue'
import Primitive from '../../lib/Primitive.vue'
import { buttonGroupContext } from './context'
import { useRipple } from '../../lib/useRipple'

const props = withDefaults(defineProps<ButtonGroupItemProps>(), { as: 'button' })
const slots = useSlots()
const group = inject(buttonGroupContext, {
  variant: 'standard',
  size: 'sm',
  type: 'none',
  orientation: 'horizontal',
  disabled: false,
})
const id = useId()
const disabled = computed(() => props.disabled || group.disabled)
const itemAttrs = computed(() => ({
  'data-slot': 'button-group-item',
  'data-m3-action': 'button-group-item',
  'data-variant': group.variant,
  'data-size': group.size,
  'data-orientation': group.orientation,
  'data-disabled': disabled.value ? '' : undefined,
  class: cn(props.class),
}))

const ItemContent = () => [
  slots.leading && h('span', { 'data-slot': 'button-group-item-icon', 'aria-hidden': true }, slots.leading()),
  slots.default?.(),
  slots.trailing && h('span', { 'data-slot': 'button-group-item-icon', 'aria-hidden': true }, slots.trailing()),
]

useRipple()
</script>

<template>
  <Primitive
    v-if="group.type === 'none'"
    v-bind="{ ...itemAttrs, type: 'button', disabled }"
    :as="as"
    :as-child="asChild"
  >
    <slot v-if="asChild || as === 'template'" />
    <ItemContent v-else />
  </Primitive>
  <Toggle v-else :value="value ?? id" :disabled="disabled">
    <template #render="{ props: bindings, state }">
      <Primitive
        v-bind="{
          ...bindings,
          ...itemAttrs,
          disabled: as === 'button' && !asChild && state.disabled ? true : bindings.disabled,
        }"
        :as="as"
        :as-child="asChild"
        :data-state="state.pressed ? 'on' : 'off'"
        :data-selected="state.pressed"
      >
        <slot v-if="asChild || as === 'template'" />
        <ItemContent v-else />
      </Primitive>
    </template>
  </Toggle>
</template>
