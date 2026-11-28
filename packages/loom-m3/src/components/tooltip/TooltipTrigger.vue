<script lang="ts">
import type { TooltipTriggerProps as RootProps } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface TooltipTriggerProps extends RootProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { TooltipTrigger as Root, useForwardProps } from 'reka-ui'
import { cn } from '../../lib/cn'

const { class: className, ...props } = defineProps<TooltipTriggerProps>()
const forwarded = useForwardProps(props)
</script>

<template>
  <Root v-bind="forwarded" data-slot="tooltip-trigger" :class="cn(className)">
    <slot />
  </Root>
</template>
