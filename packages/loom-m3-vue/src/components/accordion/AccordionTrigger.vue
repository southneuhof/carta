<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'

export interface AccordionTriggerProps {
  as?: string | Component
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { chevronDown } from '@southneuhof/loom-m3-core/icons'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { AccordionHeader, AccordionTrigger as Root } from '@ui-sdk/vue/accordion'
import { inject } from 'vue'
import Primitive from '../../lib/Primitive.vue'
import { accordionContext } from './context'
import { useRipple } from '../../lib/useRipple'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<AccordionTriggerProps>(), { as: 'button' })
const context = inject(accordionContext)

function triggerAttributes(part: Record<string, unknown>, disabled: boolean): Record<string, unknown> {
  const button = props.as === 'button' || typeof props.as !== 'string'
  return {
    ...part,
    type: button ? part.type : undefined,
    disabled: button && disabled || undefined,
    tabindex: disabled && !button ? -1 : part.tabindex,
  }
}

useRipple()
</script>

<template>
  <AccordionHeader data-slot="accordion-header">
    <Root v-bind="$attrs" data-slot="accordion-trigger" :class="cn(props.class)">
      <template #render="{ props: part, state }">
        <Primitive
          :as="as"
          v-bind="triggerAttributes(part, state.disabled)"
          :data-orientation="context?.orientation()"
          :data-state="state.open ? 'open' : 'closed'"
        >
          <span v-if="$slots.leading" data-slot="accordion-trigger-leading" aria-hidden="true">
            <slot name="leading" />
          </span>
          <span data-slot="accordion-trigger-label"><slot /></span>
          <span data-slot="accordion-trigger-icon" aria-hidden="true">
            <slot name="icon">
              <svg v-bind="chevronDown.svg" width="24" height="24" aria-hidden="true">
                <path v-bind="chevronDown.path" />
              </svg>
            </slot>
          </span>
        </Primitive>
      </template>
    </Root>
  </AccordionHeader>
</template>
