<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'

export interface ComboboxCancelProps {
  disabled?: boolean
  as?: string | Component
  asChild?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { Button as SdkButton } from '@ui-sdk/vue/button'
import { inject } from 'vue'
import Primitive from '../../lib/Primitive.vue'
import { comboboxFieldKey, comboboxKey } from './context'
import { useRipple } from '../../lib/useRipple'

const props = defineProps<ComboboxCancelProps>()
const field = inject(comboboxFieldKey)
const root = inject(comboboxKey)

useRipple()
</script>

<template>
  <SdkButton
    type="button"
    data-slot="combobox-cancel" data-m3-action="combobox-cancel"
    :disabled="disabled || field?.disabled || root?.disabled()"
    :aria-label="typeof $attrs['aria-label'] === 'string' ? $attrs['aria-label'] : 'Clear search'"
    :class="cn('m3-state-layer m3-focus-ring', props.class)"
    @click="root?.clearSearch"
  >
    <template #render="{ props: bindings }">
      <Primitive v-bind="bindings" :as="as ?? 'button'" :as-child="asChild" data-slot="combobox-cancel" data-m3-action="combobox-cancel">
        <slot>
          <slot name="icon">
            <svg data-slot="combobox-close" viewBox="0 -960 960 960" width="20" height="20" fill="currentColor" aria-hidden="true">
              <path data-slot="combobox-close-glyph" d="M480-424 284-228q-11 11-28 11t-28-11q-11-11-11-28t11-28l196-196-196-196q-11-11-11-28t11-28q11-11 28-11t28 11l196 196 196-196q11-11 28-11t28 11q11 11 11 28t-11 28L536-480l196 196q11 11 11 28t-11 28q-11 11-28 11t-28-11L480-424Z" />
            </svg>
          </slot>
        </slot>
      </Primitive>
    </template>
  </SdkButton>
</template>
