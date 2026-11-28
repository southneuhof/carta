<script lang="ts">
import type { ComboboxLabelProps as RootProps } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface ComboboxLabelProps extends RootProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { ComboboxLabel, useForwardProps } from 'reka-ui'
import { cn } from '../../lib/cn'
import { menuLabel } from '../../lib/menu-classes'

const { class: className, ...props } = defineProps<ComboboxLabelProps>()
const forwarded = useForwardProps(props)
</script>

<template>
  <ComboboxLabel v-bind="forwarded" data-slot="combobox-label" :class="cn(menuLabel, className)">
    <slot />
  </ComboboxLabel>
</template>
