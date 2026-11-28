<script lang="ts">
import type { SelectLabelProps as RootProps } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface SelectLabelProps extends RootProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { SelectLabel, useForwardProps } from 'reka-ui'
import { cn } from '../../lib/cn'
import { menuLabel } from '../../lib/menu-classes'

const { class: className, ...props } = defineProps<SelectLabelProps>()
const forwarded = useForwardProps(props)
</script>

<template>
  <SelectLabel v-bind="forwarded" data-slot="select-label" :class="cn(menuLabel, className)">
    <slot />
  </SelectLabel>
</template>
