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
import { chevronDown } from '@southneuhof/loom-m3-core/icons'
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
              <svg v-bind="chevronDown.svg" data-slot="combobox-chevron" width="24" height="24">
                <path v-bind="chevronDown.path" data-slot="combobox-chevron-glyph" />
              </svg>
            </slot>
          </span>
        </slot>
      </Primitive>
    </template>
  </SdkTrigger>
</template>
