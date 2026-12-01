<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'

export interface PopoverTriggerProps {
  as?: string | Component
  asChild?: boolean
  disabled?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { PopoverTrigger as Root } from '@ui-sdk/vue/popover'
import { inject, mergeProps } from 'vue'
import { asHTMLElement } from '../../lib/floating'
import { popoverContext } from './context'
import Primitive from '../../lib/Primitive.vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<PopoverTriggerProps>(), { as: 'button' })

const context = inject(popoverContext)
function setTrigger(value: unknown) {
  if (context) context.trigger.value = asHTMLElement(value)
}
</script>

<template>
  <Root :disabled="disabled">
    <template #render="{ props: bindings, state }">
      <Primitive
        :ref="setTrigger"
        v-bind="mergeProps(bindings, $attrs)"
        :as="as"
        :as-child="asChild"
        :data-slot="$attrs['data-slot'] ?? 'popover-trigger'"
        :data-state="state.open ? 'open' : 'closed'"
        :class="cn(props.class)"
      >
        <slot />
      </Primitive>
    </template>
  </Root>
</template>
