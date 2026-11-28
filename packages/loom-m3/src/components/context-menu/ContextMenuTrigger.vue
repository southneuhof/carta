<script lang="ts">
import type { ContextMenuTriggerProps as RootProps } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface ContextMenuTriggerProps extends RootProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { ContextMenuTrigger as Root, useForwardProps } from 'reka-ui'
import { cn } from '../../lib/cn'

const { class: className, ...props } = defineProps<ContextMenuTriggerProps>()
const forwarded = useForwardProps(props)
</script>

<template>
  <Root v-bind="forwarded" data-slot="context-menu-trigger" :class="cn(className)">
    <slot />
  </Root>
</template>
