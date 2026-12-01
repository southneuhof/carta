<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'

export interface ComboboxTriggerProps {
  disabled?: boolean
  as?: string | Component
  asChild?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { ComboboxTrigger as SdkTrigger } from '@ui-sdk/vue/combobox'
import { inject } from 'vue'
import Primitive from '../../lib/Primitive.vue'
import { comboboxFieldKey } from './context'
import { useRipple } from '../../lib/useRipple'

const props = defineProps<ComboboxTriggerProps>()
const field = inject(comboboxFieldKey)

useRipple()
</script>

<template>
  <SdkTrigger
    data-slot="combobox-trigger"
    :disabled="disabled || field?.disabled || undefined"
    :aria-label="typeof $attrs['aria-label'] === 'string' ? $attrs['aria-label'] : 'Show options'"
    :class="cn('m3-state-layer m3-focus-ring', props.class)"
  >
    <template #render="{ props: bindings }">
      <Primitive v-bind="bindings" :as="as ?? 'button'" :as-child="asChild" data-slot="combobox-trigger">
        <slot>
          <span data-slot="combobox-trigger-icon" aria-hidden="true">
            <slot name="icon">
              <svg data-slot="combobox-chevron" viewBox="0 -960 960 960" width="24" height="24" fill="currentColor">
                <path data-slot="combobox-chevron-glyph" d="M480-361q-8 0-15-2.5t-13-8.5L268-556q-11-11-11-28t11-28q11-11 28-11t28 11l156 156 156-156q11-11 28-11t28 11q11 11 11 28t-11 28L508-372q-6 6-13 8.5t-15 2.5Z" />
              </svg>
            </slot>
          </span>
        </slot>
      </Primitive>
    </template>
  </SdkTrigger>
</template>
