<script lang="ts">
import type { PopoverAnchorProps as RootProps } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface PopoverAnchorProps extends RootProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { PopoverAnchor as Root, useForwardProps } from 'reka-ui'
import { cn } from '../../lib/cn'

const { class: className, ...props } = defineProps<PopoverAnchorProps>()
const forwarded = useForwardProps(props)
</script>

<template>
  <Root v-bind="forwarded" data-slot="popover-anchor" :class="cn(className)">
    <slot />
  </Root>
</template>
