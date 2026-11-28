<script lang="ts">
import type { ComboboxItemIndicatorProps as RootProps } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface ComboboxItemIndicatorProps extends RootProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { ComboboxItemIndicator, useForwardProps } from 'reka-ui'
import { cn } from '../../lib/cn'
import { menuIcon } from '../../lib/menu-classes'

const { class: className, ...props } = defineProps<ComboboxItemIndicatorProps>()
const forwarded = useForwardProps(props)
</script>

<template>
  <ComboboxItemIndicator v-bind="{ ...forwarded, 'aria-hidden': true }" data-slot="combobox-item-indicator" :class="cn(menuIcon, className)">
    <slot />
  </ComboboxItemIndicator>
</template>
