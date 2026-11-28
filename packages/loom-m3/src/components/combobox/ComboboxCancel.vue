<script lang="ts">
import type { ComboboxCancelProps as RootProps } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface ComboboxCancelProps extends RootProps {
  disabled?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { ComboboxCancel, injectComboboxRootContext, useForwardProps } from 'reka-ui'
import { inject } from 'vue'
import { cn } from '../../lib/cn'
import { comboboxFieldContext } from './ComboboxAnchor.vue'

const { class: className, disabled, ...props } = defineProps<ComboboxCancelProps>()
const forwarded = useForwardProps(props)
const field = inject(comboboxFieldContext, undefined)
const root = injectComboboxRootContext()
</script>

<template>
  <ComboboxCancel
    v-bind="{
      ...forwarded,
      'aria-label': $attrs['aria-label'] ?? 'Clear search',
      disabled: disabled || field?.disabled || root.disabled.value,
    }"
    data-slot="combobox-cancel"
    :class="cn('inline-grid size-8 shrink-0 place-items-center rounded-full text-on-surface-variant m3-state-layer m3-focus-ring enabled:cursor-pointer disabled:text-on-surface/38 [&>svg]:size-5', className)"
  >
    <slot name="icon">
      <svg data-slot="combobox-close" viewBox="0 -960 960 960" width="20" height="20" fill="currentColor" aria-hidden="true">
        <path data-slot="combobox-close-glyph" d="M480-424 284-228q-11 11-28 11t-28-11q-11-11-11-28t11-28l196-196-196-196q-11-11-11-28t11-28q11-11 28-11t28 11l196 196 196-196q11-11 28-11t28 11q11 11 11 28t-11 28L536-480l196 196q11 11 11 28t-11 28q-11 11-28 11t-28-11L480-424Z" />
      </svg>
    </slot>
  </ComboboxCancel>
</template>
