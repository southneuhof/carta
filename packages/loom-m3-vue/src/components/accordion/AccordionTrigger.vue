<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'

export interface AccordionTriggerProps {
  as?: string | Component
  class?: ClassValue
}
</script>

<script setup lang="ts">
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
              <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">
                <path transform="translate(0 24) scale(.025)" d="M480-361q-8 0-15-2.5t-13-8.5L268-556q-11-11-11-28t11-28q11-11 28-11t28 11l156 156 156-156q11-11 28-11t28 11q11 11 11 28t-11 28L508-372q-6 6-13 8.5t-15 2.5Z" />
              </svg>
            </slot>
          </span>
        </Primitive>
      </template>
    </Root>
  </AccordionHeader>
</template>
