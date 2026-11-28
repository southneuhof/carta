<script lang="ts">
import type { TabsTriggerProps as RootProps } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface TabsTriggerProps extends RootProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { TabsTrigger as Root, useForwardProps } from 'reka-ui'
import { inject } from 'vue'
import { cn } from '../../lib/cn'
import { tabsContext } from './context'

const { class: className, ...props } = defineProps<TabsTriggerProps>()
const forwarded = useForwardProps(props)
const context = inject(tabsContext)
</script>

<template>
  <Root
    v-bind="forwarded"
    data-slot="tabs-trigger"
    :class="cn(
      'relative inline-flex shrink-0 cursor-pointer items-center justify-center px-4 m3-title-small text-on-surface-variant data-[state=active]:text-primary m3-state-layer m3-focus-ring whitespace-nowrap disabled:opacity-38 disabled:pointer-events-none',
      context?.variant !== 'secondary' && $slots.icon ? 'flex-col min-h-16 py-2.5 gap-0.5' : 'min-h-12 gap-2',
      className,
    )"
  >
    <span v-if="$slots.icon && !props.asChild && props.as !== 'template'" data-slot="tabs-trigger-icon" aria-hidden="true" class="inline-flex shrink-0 [&>svg]:size-6">
      <slot name="icon" />
    </span>
    <slot />
  </Root>
</template>
