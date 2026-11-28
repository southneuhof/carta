<script lang="ts">
import type { ComboboxGroupProps as RootProps } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface ComboboxGroupProps extends RootProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { ComboboxGroup, useForwardProps } from 'reka-ui'
import { cn } from '../../lib/cn'
import { menuGroup } from '../../lib/menu-classes'

const { class: className, ...props } = defineProps<ComboboxGroupProps>()
const forwarded = useForwardProps(props)
</script>

<template>
  <ComboboxGroup v-bind="forwarded" data-slot="combobox-group" :class="cn(menuGroup, className)">
    <slot />
  </ComboboxGroup>
</template>
