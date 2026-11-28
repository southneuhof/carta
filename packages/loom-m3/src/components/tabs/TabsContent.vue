<script lang="ts">
import type { TabsContentProps as RootProps } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface TabsContentProps extends RootProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { TabsContent as Root, useForwardProps } from 'reka-ui'
import { cn } from '../../lib/cn'

const { class: className, ...props } = defineProps<TabsContentProps>()
const forwarded = useForwardProps(props)
</script>

<template>
  <Root v-bind="forwarded" data-slot="tabs-content" :class="cn('outline-none m3-focus-ring', className)">
    <slot />
  </Root>
</template>
