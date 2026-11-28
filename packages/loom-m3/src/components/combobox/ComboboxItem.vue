<script lang="ts">
import type { AcceptableValue, ComboboxItemProps as RootProps } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface ComboboxItemProps<T extends AcceptableValue = AcceptableValue> extends RootProps<T> {
  class?: ClassValue
}
</script>

<script setup lang="ts" generic="T extends AcceptableValue = AcceptableValue">
import { ComboboxItem, useForwardPropsEmits } from 'reka-ui'
import type { ComboboxItemEmits } from 'reka-ui'
import { cn } from '../../lib/cn'
import { menuItem } from '../../lib/menu-classes'
import ComboboxItemIndicator from './ComboboxItemIndicator.vue'

const { class: className, ...props } = defineProps<ComboboxItemProps<T>>()
const emit = defineEmits<ComboboxItemEmits<T>>()
const forwarded = useForwardPropsEmits(props, emit)
</script>

<template>
  <ComboboxItem
    v-bind="forwarded"
    :value="props.value"
    data-slot="combobox-item"
    :class="cn(menuItem, className)"
  >
    <span data-slot="combobox-item-text" class="min-w-0 flex-1 truncate"><slot /></span>
    <ComboboxItemIndicator>
      <slot name="indicator">
        <svg data-slot="combobox-item-check" viewBox="0 -960 960 960" width="20" height="20" fill="currentColor">
          <path data-slot="combobox-item-check-glyph" d="m382-354 339-339q12-12 28-12t28 12q12 12 12 28.5T777-636L410-268q-12 12-28 12t-28-12L182-440q-12-12-11.5-28.5T183-497q12-12 28.5-12t28.5 12l142 143Z" />
        </svg>
      </slot>
    </ComboboxItemIndicator>
  </ComboboxItem>
</template>
