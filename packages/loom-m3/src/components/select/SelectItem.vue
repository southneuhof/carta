<script lang="ts">
import type { SelectItemProps as RootProps } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface SelectItemProps extends RootProps<string> {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { SelectItem, SelectItemIndicator, SelectItemText, useForwardPropsEmits } from 'reka-ui'
import type { SelectItemEmits } from 'reka-ui'
import { cn } from '../../lib/cn'
import { menuIcon, menuItem } from '../../lib/menu-classes'

const { class: className, ...props } = defineProps<SelectItemProps>()
const emit = defineEmits<SelectItemEmits<string>>()
const forwarded = useForwardPropsEmits(props, emit)
</script>

<template>
  <SelectItem v-bind="forwarded" data-slot="select-item" :class="cn(menuItem, className)">
    <SelectItemText data-slot="select-item-text" class="min-w-0 flex-1 truncate"><slot /></SelectItemText>
    <SelectItemIndicator data-slot="select-item-indicator" v-bind="{ 'aria-hidden': 'true' }" :class="menuIcon">
      <slot name="indicator">
        <svg data-slot="select-item-check" viewBox="0 -960 960 960" width="20" height="20" fill="currentColor">
          <path data-slot="select-item-check-glyph" d="m382-354 339-339q12-12 28-12t28 12q12 12 12 28.5T777-636L410-268q-12 12-28 12t-28-12L182-440q-12-12-11.5-28.5T183-497q12-12 28.5-12t28.5 12l142 143Z" />
        </svg>
      </slot>
    </SelectItemIndicator>
  </SelectItem>
</template>
