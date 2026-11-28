<script lang="ts">
import type { SelectSeparatorProps as RootProps } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface SelectSeparatorProps extends RootProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { SelectSeparator, useForwardProps } from 'reka-ui'
import { cn } from '../../lib/cn'
import { menuSeparator } from '../../lib/menu-classes'

const { class: className, ...props } = defineProps<SelectSeparatorProps>()
const forwarded = useForwardProps(props)
</script>

<template>
  <SelectSeparator v-bind="forwarded" data-slot="select-separator" :class="cn(menuSeparator, className)">
    <slot />
  </SelectSeparator>
</template>
