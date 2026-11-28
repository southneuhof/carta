<script lang="ts">
import type { PopoverTriggerProps as RootProps } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface PopoverTriggerProps extends RootProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { PopoverTrigger as Root, useForwardProps } from 'reka-ui'
import { cn } from '../../lib/cn'

const { class: className, ...props } = defineProps<PopoverTriggerProps>()
const forwarded = useForwardProps(props)
</script>

<template>
  <Root v-bind="forwarded" data-slot="popover-trigger" :class="cn(className)">
    <slot />
  </Root>
</template>
