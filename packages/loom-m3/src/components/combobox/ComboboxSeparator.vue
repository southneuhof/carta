<script lang="ts">
import type { ComboboxSeparatorProps as RootProps } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface ComboboxSeparatorProps extends RootProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { ComboboxSeparator, useForwardProps } from 'reka-ui'
import { cn } from '../../lib/cn'
import { menuSeparator } from '../../lib/menu-classes'

const { class: className, ...props } = defineProps<ComboboxSeparatorProps>()
const forwarded = useForwardProps(props)
</script>

<template>
  <ComboboxSeparator v-bind="forwarded" data-slot="combobox-separator" :class="cn(menuSeparator, className)">
    <slot />
  </ComboboxSeparator>
</template>
