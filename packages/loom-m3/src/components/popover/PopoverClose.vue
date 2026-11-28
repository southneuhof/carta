<script lang="ts">
import type { PopoverCloseProps as RootProps } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface PopoverCloseProps extends RootProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { PopoverClose as Root, useForwardProps } from 'reka-ui'
import { cn } from '../../lib/cn'

const { class: className, ...props } = defineProps<PopoverCloseProps>()
const forwarded = useForwardProps(props)
</script>

<template>
  <Root v-bind="forwarded" data-slot="popover-close" :class="cn(className)">
    <slot />
  </Root>
</template>
