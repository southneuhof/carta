<script lang="ts">
import type { ComboboxEmptyProps as RootProps } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface ComboboxEmptyProps extends RootProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { ComboboxEmpty, useForwardProps } from 'reka-ui'
import { cn } from '../../lib/cn'

const { class: className, ...props } = defineProps<ComboboxEmptyProps>()
const forwarded = useForwardProps(props)
</script>

<template>
  <ComboboxEmpty v-bind="forwarded" data-slot="combobox-empty" :class="cn('px-4 py-3 m3-body-medium text-on-surface-variant', className)">
    <slot>No options</slot>
  </ComboboxEmpty>
</template>
