<script lang="ts">
import type { SelectValueProps as RootProps } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface SelectValueProps extends RootProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { SelectValue, useForwardProps } from 'reka-ui'
import { cn } from '../../lib/cn'

const { class: className, ...props } = defineProps<SelectValueProps>()
const forwarded = useForwardProps(props)
</script>

<template>
  <SelectValue v-bind="forwarded" data-slot="select-value" :class="cn('min-w-0 truncate', className)">
    <slot />
  </SelectValue>
</template>
