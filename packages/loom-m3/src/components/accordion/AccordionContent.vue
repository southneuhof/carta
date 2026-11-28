<script lang="ts">
import type { AccordionContentProps as RootProps } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface AccordionContentProps extends RootProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { AccordionContent as Root, useForwardProps } from 'reka-ui'
import { cn } from '../../lib/cn'

const { class: className, ...props } = defineProps<AccordionContentProps>()
const forwarded = useForwardProps(props)
</script>

<template>
  <Root v-bind="forwarded" data-slot="accordion-content" :class="cn('overflow-hidden px-4 pb-4 m3-body-medium text-on-surface-variant', className)">
    <slot />
  </Root>
</template>
