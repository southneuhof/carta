<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'
import type { TooltipReference } from './context'

export interface TooltipTriggerProps {
  as?: string | Component
  asChild?: boolean
  reference?: TooltipReference
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { TooltipTrigger as Root } from '@ui-sdk/vue/tooltip'
import { inject, mergeProps, onScopeDispose, watchEffect } from 'vue'
import Primitive from '../../lib/Primitive.vue'
import { tooltipContext } from './context'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<TooltipTriggerProps>(), { as: 'button' })
const tooltip = inject(tooltipContext, undefined)

watchEffect(() => {
  if (tooltip) tooltip.reference.value = props.reference
})

let press: ReturnType<typeof setTimeout> | undefined

function onPointerDown() {
  clearTimeout(press)
  press = setTimeout(() => { press = undefined })
}

function onFocus(event: FocusEvent) {
  if (press === undefined) tooltip?.focus(event)
}

onScopeDispose(() => clearTimeout(press))
const bindingsFor = (bindings: Record<string, unknown>, open: boolean) => mergeProps(bindings, {
  'aria-describedby': open ? bindings['aria-describedby'] : undefined,
  'data-state': tooltip?.state.value,
  onPointerdown: onPointerDown,
  onPointerleave: tooltip?.leave,
  onFocusin: onFocus,
})
</script>

<template>
  <Root v-bind="$attrs" :class="cn(props.class)">
    <template #render="{ props: bindings, state }">
      <Primitive
        v-bind="bindingsFor(bindings, state.open)"
        :as="as"
        :as-child="asChild"
        :data-slot="$attrs['data-slot'] ?? 'tooltip-trigger'"
      >
        <slot />
      </Primitive>
    </template>
  </Root>
</template>
